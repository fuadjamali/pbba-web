import { db } from "@/lib/db";

// The "About Bangladesh" home page section: a short text, the country's map and a few photos.
// One row, edited at /admin/bangladesh.

export const PHOTO_SLOTS = 4;

async function ensureRow() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS bangladesh_info (
        id INT PRIMARY KEY,
        heading VARCHAR(255) NOT NULL,
        body TEXT,
        map_image VARCHAR(500),
        photos TEXT[] NOT NULL DEFAULT '{}',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
  } catch (err) {
    // Concurrent first-time "CREATE TABLE IF NOT EXISTS" callers can race under Postgres.
    if (err.code !== "23505" && err.code !== "42P07") throw err;
  }
  // Starts empty, so the section stays hidden until someone writes its text.
  await db.query(
    "INSERT INTO bangladesh_info (id, heading) VALUES (1, 'About Bangladesh') ON CONFLICT (id) DO NOTHING"
  );
}

export async function getBangladeshInfo() {
  await ensureRow();
  const { rows } = await db.query("SELECT * FROM bangladesh_info WHERE id = 1");
  return rows[0];
}

export async function updateBangladeshInfo({ heading, body, mapImage, photos }) {
  await ensureRow();
  await db.query(
    `UPDATE bangladesh_info SET heading = $1, body = $2, map_image = $3, photos = $4,
       updated_at = now() WHERE id = 1`,
    [heading, body || null, mapImage || null, photos]
  );
}
