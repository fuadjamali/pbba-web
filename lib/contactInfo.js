import { db } from "@/lib/db";

async function ensureTable() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS contact_info (
      id SERIAL PRIMARY KEY,
      heading VARCHAR(255) NOT NULL DEFAULT 'Contact Us',
      subheading TEXT,
      address TEXT,
      phone VARCHAR(50),
      email VARCHAR(255),
      enabled BOOLEAN NOT NULL DEFAULT true,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  // One office per line, "Office name: full address" (see lib/offices.js). `address` stays the
  // main address, used by the map and the search engine data.
  await db.query("ALTER TABLE contact_info ADD COLUMN IF NOT EXISTS offices TEXT");
}

// Singleton, always row id=1 — seeded via an explicit id (not the SERIAL default) with
// ON CONFLICT DO NOTHING, atomic under concurrent requests. See lib/businessInfo.js's
// ensureRow comment for why ("SELECT COUNT then INSERT if empty" is racy and duplicated
// business_info for real during ordinary concurrent page loads).
async function ensureRow() {
  await db.query(
    `INSERT INTO contact_info (id, heading, subheading, address, phone, email, enabled)
     VALUES (1, $1, $2, $3, $4, $5, $6)
     ON CONFLICT (id) DO NOTHING`,
    [
      "Contact Us",
      "Get in touch with us directly.",
      "YOUR_BUSINESS_ADDRESS",
      "YOUR_PHONE_NUMBER",
      "hello@example.com",
      true,
    ]
  );
}

export async function getContactInfo() {
  await ensureTable();
  await ensureRow();
  const { rows } = await db.query("SELECT * FROM contact_info WHERE id = 1");
  return rows[0];
}

// Quick on/off switch for Settings → Feature Config, without needing the full form payload
// updateContactInfo requires — leaves heading/subheading/address/phone/email untouched.
export async function setContactInfoEnabled(enabled) {
  await ensureTable();
  await ensureRow();
  await db.query("UPDATE contact_info SET enabled = $1, updated_at = now() WHERE id = 1", [
    enabled,
  ]);
}

// `offices` is left as it is when a caller doesn't pass it.
export async function updateContactInfo({ heading, subheading, address, phone, email, enabled, offices }) {
  await ensureTable();
  await ensureRow();
  await db.query(
    `UPDATE contact_info
     SET heading = $1, subheading = $2, address = $3, phone = $4, email = $5, enabled = $6,
         offices = CASE WHEN $7 THEN $8 ELSE offices END, updated_at = now()
     WHERE id = 1`,
    [
      heading,
      subheading || null,
      address || null,
      phone || null,
      email || null,
      enabled,
      offices !== undefined,
      offices || null,
    ]
  );
}
