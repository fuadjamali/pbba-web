import { db } from "@/lib/db";

// A person, entered once, independent of any team. team_members (in lib/teamMembers.js) holds
// one row per team *membership* — a person can have several (e.g. the 2025 Executive Committee
// and the 2026 one) all pointing at the same person_id, so editing a photo or contact detail
// here updates it everywhere that person appears instead of needing to be repeated per team.
async function ensureTable() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS people (
        id SERIAL PRIMARY KEY,
        id_no VARCHAR(50),
        name VARCHAR(255) NOT NULL,
        contact_no VARCHAR(50),
        email VARCHAR(255),
        photo VARCHAR(500),
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
  } catch (err) {
    // "CREATE TABLE IF NOT EXISTS" isn't atomic in Postgres — concurrent first-time callers can
    // race and both attempt the create, tripping a duplicate pg_type entry. Safe to ignore: it
    // means another caller already created the table. See docs/developer-notes.md's
    // "Table-creation races" section.
    if (err.code !== "23505" && err.code !== "42P07") throw err;
  }
}

export { ensureTable as ensurePeopleTable };

export async function getPeople() {
  await ensureTable();
  const { rows } = await db.query("SELECT * FROM people ORDER BY name ASC");
  return rows;
}

export async function getPerson(id) {
  await ensureTable();
  const { rows } = await db.query("SELECT * FROM people WHERE id = $1", [id]);
  return rows[0] || null;
}

export async function createPerson({ idNo, name, contactNo, email, photo }) {
  await ensureTable();
  const {
    rows: [person],
  } = await db.query(
    `INSERT INTO people (id_no, name, contact_no, email, photo)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [idNo || null, name, contactNo || null, email || null, photo || null]
  );
  return person.id;
}

export async function updatePerson(id, { idNo, name, contactNo, email, photo }) {
  await ensureTable();
  await db.query(
    `UPDATE people
     SET id_no = $1, name = $2, contact_no = $3, email = $4, photo = $5, updated_at = now()
     WHERE id = $6`,
    [idNo || null, name, contactNo || null, email || null, photo || null, id]
  );
}

// team_members.person_id has ON DELETE CASCADE — deleting a person deletes every team
// membership row for them too. The admin UI warns about this in the delete confirmation.
export async function deletePerson(id) {
  await ensureTable();
  await db.query("DELETE FROM people WHERE id = $1", [id]);
}
