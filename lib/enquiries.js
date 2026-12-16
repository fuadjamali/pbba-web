import { db } from "@/lib/db";

// Basic abuse limits. They count saved rows, so they work across server instances without
// storing visitors' IP addresses.
const WINDOW_MINUTES = 10;
const MAX_PER_EMAIL = 3;
const MAX_OVERALL = 50;

const LIMITS = { name: 255, company: 255, email: 255, phone: 50, message: 5000 };

export async function ensureTable() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS enquiries (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        message TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
  } catch (err) {
    // Concurrent first-time "CREATE TABLE IF NOT EXISTS" callers can race under Postgres.
    if (err.code !== "23505" && err.code !== "42P07") throw err;
  }
  await db.query("ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS company VARCHAR(255)");
  // When the sender ticked the privacy box. NULL for enquiries received before the box existed.
  await db.query("ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS consent_at TIMESTAMPTZ");
}

export function enquiryReference(id) {
  return `ENQ-${String(id).padStart(6, "0")}`;
}

// Returns { data } for a usable submission, or { error } with a message safe to show.
export function readEnquiry(body) {
  const data = {};
  for (const [field, max] of Object.entries(LIMITS)) {
    const value = typeof body?.[field] === "string" ? body[field].trim() : "";
    if (value.length > max) return { error: `The ${field} is too long.` };
    data[field] = value;
  }
  if (!data.name || !data.email || !data.message) {
    return { error: "Name, email, and message are required." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return { error: "Enter a valid email address." };
  }
  if (body.consent !== true) {
    return { error: "Please tick the privacy box so we can reply to you." };
  }
  return { data };
}

export async function isRateLimited(email) {
  await ensureTable();
  const { rows } = await db.query(
    `SELECT COUNT(*) FILTER (WHERE lower(email) = lower($1))::int AS by_email,
            COUNT(*)::int AS overall
     FROM enquiries WHERE created_at > now() - make_interval(mins => $2)`,
    [email, WINDOW_MINUTES]
  );
  return rows[0].by_email >= MAX_PER_EMAIL || rows[0].overall >= MAX_OVERALL;
}

export async function createEnquiry({ name, company, email, phone, message }) {
  await ensureTable();
  const { rows } = await db.query(
    `INSERT INTO enquiries (name, company, email, phone, message, consent_at)
     VALUES ($1, $2, $3, $4, $5, now()) RETURNING id`,
    [name, company || null, email, phone || null, message]
  );
  return rows[0].id;
}

export async function getEnquiries(limit = 100) {
  await ensureTable();
  const { rows } = await db.query(
    "SELECT * FROM enquiries ORDER BY created_at DESC LIMIT $1",
    [limit]
  );
  return rows;
}
