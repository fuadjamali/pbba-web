import { db } from "@/lib/db";

async function ensureTable() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS gallery_photos (
      id SERIAL PRIMARY KEY,
      image VARCHAR(500) NOT NULL,
      caption VARCHAR(255),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  // Which crop ratio (see lib/photoAspectRatios.js) the photo was saved at — "9:16" (portrait) or
  // "16:9" (landscape). Pre-existing rows default to "1:1" so they keep rendering exactly as
  // before (a square box with object-cover) rather than being force-fit into a shape they were
  // never cropped to.
  await db.query(`
    ALTER TABLE gallery_photos ADD COLUMN IF NOT EXISTS aspect_ratio VARCHAR(10) NOT NULL DEFAULT '1:1';
  `);
  // Admin-editable "photo date" (defaults to the day it was added) — the gallery sorts by this,
  // latest first, rather than upload order, so an admin can backdate an older photo and have it
  // land in the right place.
  await db.query(`
    ALTER TABLE gallery_photos ADD COLUMN IF NOT EXISTS photo_date DATE NOT NULL DEFAULT CURRENT_DATE;
  `);
}

// Same placeholder-content convention as every other CRUD section.
const DEFAULT_PHOTOS = [
  { image: "/images/portfolio-1.jpg", caption: "GALLERY_PHOTO_1_CAPTION" },
  { image: "/images/portfolio-2.jpg", caption: "GALLERY_PHOTO_2_CAPTION" },
  { image: "/images/portfolio-3.jpg", caption: "GALLERY_PHOTO_3_CAPTION" },
];

async function seedIfEmpty() {
  const { rows } = await db.query("SELECT COUNT(*)::int AS count FROM gallery_photos");
  if (rows[0].count > 0) return;

  for (const p of DEFAULT_PHOTOS) {
    await db.query(
      "INSERT INTO gallery_photos (image, caption) VALUES ($1, $2)",
      [p.image, p.caption]
    );
  }
}

// Sorted by the admin-editable photo_date (latest to oldest), not upload order — lets an admin
// backdate an older photo and have it land in the right place instead of always at the top.
export async function getPhotos() {
  await ensureTable();
  await seedIfEmpty();
  const { rows } = await db.query(
    "SELECT * FROM gallery_photos ORDER BY photo_date DESC, id DESC"
  );
  return rows;
}

export async function getRecentPhotos(limit = 3) {
  await ensureTable();
  await seedIfEmpty();
  const { rows } = await db.query(
    "SELECT * FROM gallery_photos ORDER BY photo_date DESC, id DESC LIMIT $1",
    [limit]
  );
  return rows;
}

export async function getPhoto(id) {
  await ensureTable();
  const { rows } = await db.query("SELECT * FROM gallery_photos WHERE id = $1", [id]);
  return rows[0] || null;
}

export async function createPhoto({ image, caption, aspectRatio, photoDate }) {
  await ensureTable();
  await db.query(
    "INSERT INTO gallery_photos (image, caption, aspect_ratio, photo_date) VALUES ($1, $2, $3, COALESCE($4, CURRENT_DATE))",
    [image, caption || null, aspectRatio || "1:1", photoDate || null]
  );
}

export async function updatePhoto(id, { image, caption, aspectRatio, photoDate }) {
  await ensureTable();
  await db.query(
    "UPDATE gallery_photos SET image = $1, caption = $2, aspect_ratio = $3, photo_date = COALESCE($4, CURRENT_DATE), updated_at = now() WHERE id = $5",
    [image, caption || null, aspectRatio || "1:1", photoDate || null, id]
  );
}

export async function deletePhoto(id) {
  await ensureTable();
  await db.query("DELETE FROM gallery_photos WHERE id = $1", [id]);
}
