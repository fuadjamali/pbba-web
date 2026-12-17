import { db } from "@/lib/db";

// Messages of Support: quotes from named people, entered by an admin and shown on the home page with a
// photo. Different from lib/testimonials.js, which holds star-rated reviews sent in by customers.

async function ensureTable() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS endorsements (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        job_title VARCHAR(255),
        organisation VARCHAR(255),
        quote TEXT NOT NULL,
        photo VARCHAR(500),
        display_order INT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
  } catch (err) {
    // Concurrent first-time "CREATE TABLE IF NOT EXISTS" callers can race under Postgres.
    if (err.code !== "23505" && err.code !== "42P07") throw err;
  }
}

export async function getEndorsements() {
  await ensureTable();
  const { rows } = await db.query("SELECT * FROM endorsements ORDER BY display_order, id");
  return rows;
}

export async function getEndorsement(id) {
  await ensureTable();
  if (!/^\d{1,9}$/.test(String(id))) return null;
  const { rows } = await db.query("SELECT * FROM endorsements WHERE id = $1", [id]);
  return rows[0] || null;
}

export async function createEndorsement({ name, jobTitle, organisation, quote, photo, displayOrder }) {
  await ensureTable();
  await db.query(
    `INSERT INTO endorsements (name, job_title, organisation, quote, photo, display_order)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [name, jobTitle || null, organisation || null, quote, photo || null, displayOrder]
  );
}

export async function updateEndorsement(id, { name, jobTitle, organisation, quote, photo, displayOrder }) {
  await ensureTable();
  await db.query(
    `UPDATE endorsements SET name = $1, job_title = $2, organisation = $3, quote = $4,
       photo = $5, display_order = $6 WHERE id = $7`,
    [name, jobTitle || null, organisation || null, quote, photo || null, displayOrder, id]
  );
}

export async function deleteEndorsement(id) {
  await ensureTable();
  await db.query("DELETE FROM endorsements WHERE id = $1", [id]);
}
