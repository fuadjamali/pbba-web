import { db } from "@/lib/db";

// The "/join" membership application form: the applications sent in, and the page's own wording
// (a single row, edited at /admin/applications).

export const REGISTRATION_TYPES = [
  { value: "individual", label: "As an individual" },
  { value: "business", label: "As a business" },
];

// Same basic abuse limits as enquiries: they count saved rows, so no IP addresses are stored.
const WINDOW_MINUTES = 10;
const MAX_PER_EMAIL = 3;
const MAX_OVERALL = 50;

const LIMITS = { company: 255, name: 255, phone: 50, email: 255 };

const DEFAULT_TEXT = {
  heading: "Become a member",
  intro: "Fill in the form below to apply for membership.",
  benefits: "",
  terms: "We will hold your details on our database and use them to manage your membership.",
};

async function createTable(sql) {
  try {
    await db.query(sql);
  } catch (err) {
    // Concurrent first-time "CREATE TABLE IF NOT EXISTS" callers can race under Postgres.
    if (err.code !== "23505" && err.code !== "42P07") throw err;
  }
}

async function ensureTables() {
  await createTable(`
    CREATE TABLE IF NOT EXISTS membership_applications (
      id SERIAL PRIMARY KEY,
      registration_type VARCHAR(20) NOT NULL,
      company VARCHAR(255),
      name VARCHAR(255) NOT NULL,
      phone VARCHAR(50) NOT NULL,
      email VARCHAR(255) NOT NULL,
      consent_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  await createTable(`
    CREATE TABLE IF NOT EXISTS membership_form (
      id INT PRIMARY KEY,
      heading VARCHAR(255) NOT NULL,
      intro TEXT NOT NULL,
      benefits TEXT NOT NULL,
      terms TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

async function ensureTextRow() {
  await ensureTables();
  const { heading, intro, benefits, terms } = DEFAULT_TEXT;
  await db.query(
    `INSERT INTO membership_form (id, heading, intro, benefits, terms)
     VALUES (1, $1, $2, $3, $4) ON CONFLICT (id) DO NOTHING`,
    [heading, intro, benefits, terms]
  );
}

export async function getMembershipFormText() {
  await ensureTextRow();
  const { rows } = await db.query("SELECT * FROM membership_form WHERE id = 1");
  return rows[0];
}

export async function updateMembershipFormText({ heading, intro, benefits, terms }) {
  await ensureTextRow();
  await db.query(
    `UPDATE membership_form SET heading = $1, intro = $2, benefits = $3, terms = $4,
       updated_at = now() WHERE id = 1`,
    [heading, intro, benefits, terms]
  );
}

export function applicationReference(id) {
  return `JOIN-${String(id).padStart(6, "0")}`;
}

// Returns { data } for a usable submission, or { error } with a message safe to show.
export function readApplication(body) {
  const data = {};
  for (const [field, max] of Object.entries(LIMITS)) {
    const value = typeof body?.[field] === "string" ? body[field].trim() : "";
    if (value.length > max) return { error: "One of your answers is too long." };
    data[field] = value;
  }
  data.registrationType = body?.registrationType;
  if (!REGISTRATION_TYPES.some((t) => t.value === data.registrationType)) {
    return { error: "Choose a registration type." };
  }
  if (data.registrationType === "business" && !data.company) {
    return { error: "Enter your company name." };
  }
  if (!data.name || !data.phone || !data.email) {
    return { error: "Name, telephone and email are required." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return { error: "Enter a valid email address." };
  }
  if (body.consent !== true) {
    return { error: "Please tick the box to accept the terms." };
  }
  return { data };
}

export async function isRateLimited(email) {
  await ensureTables();
  const { rows } = await db.query(
    `SELECT COUNT(*) FILTER (WHERE lower(email) = lower($1))::int AS by_email,
            COUNT(*)::int AS overall
     FROM membership_applications WHERE created_at > now() - make_interval(mins => $2)`,
    [email, WINDOW_MINUTES]
  );
  return rows[0].by_email >= MAX_PER_EMAIL || rows[0].overall >= MAX_OVERALL;
}

export async function createApplication({ registrationType, company, name, phone, email }) {
  await ensureTables();
  const { rows } = await db.query(
    `INSERT INTO membership_applications (registration_type, company, name, phone, email, consent_at)
     VALUES ($1, $2, $3, $4, $5, now()) RETURNING id`,
    [registrationType, company || null, name, phone, email]
  );
  return rows[0].id;
}

export async function getApplications(limit = 500) {
  await ensureTables();
  const { rows } = await db.query(
    "SELECT * FROM membership_applications ORDER BY created_at DESC LIMIT $1",
    [limit]
  );
  return rows;
}

export async function deleteApplication(id) {
  await ensureTables();
  await db.query("DELETE FROM membership_applications WHERE id = $1", [id]);
}
