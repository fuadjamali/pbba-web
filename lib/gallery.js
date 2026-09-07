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
  // Free-text tags (lowercased, admin-entered) that power the public gallery's tag filter pills.
  // A plain Postgres array rather than a separate tags table — this is a lightweight filter
  // facet, not a many-to-many relation anything else needs to join against.
  await db.query(`
    ALTER TABLE gallery_photos ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}';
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

// Paginated + optionally tag/year/month/search-filtered — used by the public /gallery page so a
// gallery with hundreds of photos only ever loads one page of images at a time instead of the
// whole set. Fetches one extra row past `limit` to learn whether there's a next page without a
// separate COUNT query; any filter left null matches everything. `search` matches either the
// caption or any tag (case-insensitive substring) — a single free-text box covering both, rather
// than making a visitor choose "search caption" vs "search tags".
export async function getPhotosPage({
  tag = null,
  year = null,
  month = null,
  search = null,
  offset = 0,
  limit = 24,
} = {}) {
  await ensureTable();
  await seedIfEmpty();
  const { rows } = await db.query(
    `SELECT * FROM gallery_photos
     WHERE ($1::text IS NULL OR $1 = ANY(tags))
       AND ($2::int IS NULL OR EXTRACT(YEAR FROM photo_date) = $2)
       AND ($3::int IS NULL OR EXTRACT(MONTH FROM photo_date) = $3)
       AND (
         $4::text IS NULL
         OR caption ILIKE '%' || $4 || '%'
         OR EXISTS (SELECT 1 FROM unnest(tags) AS t WHERE t ILIKE '%' || $4 || '%')
       )
     ORDER BY photo_date DESC, id DESC
     LIMIT $5 OFFSET $6`,
    [tag || null, year || null, month || null, search || null, limit + 1, offset]
  );
  return { photos: rows.slice(0, limit), hasMore: rows.length > limit };
}

// Most-used tags across the whole gallery, for the filter pills — computed here (not hardcoded
// by an admin) so the pills always reflect what's actually been tagged, "trending" as photos are
// added. Ties broken alphabetically for a stable, non-flickering pill order.
export async function getTopTags(limit = 12) {
  await ensureTable();
  await seedIfEmpty();
  const { rows } = await db.query(
    `SELECT tag, COUNT(*)::int AS count
     FROM gallery_photos, unnest(tags) AS tag
     GROUP BY tag
     ORDER BY count DESC, tag ASC
     LIMIT $1`,
    [limit]
  );
  return rows;
}

// Every (year, month) that actually has at least one photo, newest first — powers the gallery's
// Year/Month timeline filter. Returned flat (not nested) so the client can derive "which years
// exist" and "which months exist for this year" without a second round trip.
export async function getPhotoTimeline() {
  await ensureTable();
  await seedIfEmpty();
  const { rows } = await db.query(
    `SELECT EXTRACT(YEAR FROM photo_date)::int AS year,
            EXTRACT(MONTH FROM photo_date)::int AS month,
            COUNT(*)::int AS count
     FROM gallery_photos
     GROUP BY year, month
     ORDER BY year DESC, month DESC`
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

export async function createPhoto({ image, caption, aspectRatio, photoDate, tags }) {
  await ensureTable();
  await db.query(
    "INSERT INTO gallery_photos (image, caption, aspect_ratio, photo_date, tags) VALUES ($1, $2, $3, COALESCE($4, CURRENT_DATE), $5)",
    [image, caption || null, aspectRatio || "1:1", photoDate || null, tags || []]
  );
}

export async function updatePhoto(id, { image, caption, aspectRatio, photoDate, tags }) {
  await ensureTable();
  await db.query(
    "UPDATE gallery_photos SET image = $1, caption = $2, aspect_ratio = $3, photo_date = COALESCE($4, CURRENT_DATE), tags = $5, updated_at = now() WHERE id = $6",
    [image, caption || null, aspectRatio || "1:1", photoDate || null, tags || [], id]
  );
}

export async function deletePhoto(id) {
  await ensureTable();
  await db.query("DELETE FROM gallery_photos WHERE id = $1", [id]);
}
