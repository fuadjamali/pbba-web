import { db } from "@/lib/db";
import { ensureTeamsTable, getTeams } from "@/lib/teams";
import { ensurePeopleTable } from "@/lib/people";

const PEOPLE_MIGRATION_LOCK_KEY = "swap_web:team_members_people_migration";

async function ensureTable() {
  // FK dependencies — teams and people must exist before team_members can reference them.
  await ensureTeamsTable();
  await ensurePeopleTable();
  await db.query(`
    CREATE TABLE IF NOT EXISTS team_members (
      id SERIAL PRIMARY KEY,
      id_no VARCHAR(50),
      name VARCHAR(255) NOT NULL,
      title VARCHAR(255),
      contact_no VARCHAR(50),
      email VARCHAR(255),
      service_join_date DATE,
      service_end_date DATE,
      team_id INT REFERENCES teams(id) ON DELETE CASCADE,
      active BOOLEAN NOT NULL DEFAULT true,
      show_on_home BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  // Schema migration for tables created before this column existed. Defaults to true so
  // existing members keep showing on home exactly as before this feature was added.
  await db.query(`ALTER TABLE team_members ADD COLUMN IF NOT EXISTS show_on_home BOOLEAN NOT NULL DEFAULT true;`);
  await db.query(`ALTER TABLE team_members ADD COLUMN IF NOT EXISTS photo VARCHAR(500);`);
  // Individual former-member flag, for the rare case of one person leaving early while their
  // team is still current — independent of the team's own is_former (see lib/teams.js). Most
  // of the time a whole team retires together and this stays false; the team flag handles that
  // case instead. See getCurrentTeamsWithMembers/getFormerTeamsWithMembers below for how the
  // two flags combine.
  await db.query(`ALTER TABLE team_members ADD COLUMN IF NOT EXISTS is_former BOOLEAN NOT NULL DEFAULT false;`);
  // person_id: team_members rows moved from being "the person" to being "one team membership
  // of a person" — id_no/name/contact_no/email/photo above are the pre-migration columns, kept
  // in place (never dropped, per this codebase's additive-only schema convention) but no longer
  // written to; people.* is the source of truth for anyone migrated. See
  // migrateLegacyMembersToPeople below for the one-time backfill this enables.
  await db.query(`ALTER TABLE team_members ADD COLUMN IF NOT EXISTS person_id INT REFERENCES people(id) ON DELETE CASCADE;`);
  // The original table required `name` NOT NULL (back when a team_members row *was* the
  // person). createTeamMember() above no longer writes it at all — every new membership since
  // the People split was failing this constraint outright. Safe to relax unconditionally
  // (a no-op once already dropped).
  await db.query(`ALTER TABLE team_members ALTER COLUMN name DROP NOT NULL;`);
  // Lets an admin control roster order within a team (was previously always alphabetical by
  // person name, no way to e.g. put the President first) — see the ORDER BY clauses below.
  await db.query(`ALTER TABLE team_members ADD COLUMN IF NOT EXISTS display_order INT NOT NULL DEFAULT 0;`);
  await migrateLegacyMembersToPeople();
}

// One-time backfill for rows created before person_id existed: each becomes its own person,
// carrying over their name/contact/photo/id_no. Guarded by "WHERE person_id IS NULL" so it's a
// no-op on every call after the first (idempotent, matching this codebase's lazy-migration
// convention — see docs/developer-notes.md, no separate migrations runner exists). Wrapped in
// an advisory lock because this is a multi-row insert-then-update, not a single atomic
// statement — two concurrent first-requests-after-deploy could otherwise both grab the same
// unmigrated row and create two separate people for the one person. See lib/navItems.js's
// ensureSeeded() for the same pattern.
async function migrateLegacyMembersToPeople() {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [PEOPLE_MIGRATION_LOCK_KEY]);
    const { rows } = await client.query(
      "SELECT id, id_no, name, contact_no, email, photo FROM team_members WHERE person_id IS NULL"
    );
    for (const row of rows) {
      const {
        rows: [person],
      } = await client.query(
        `INSERT INTO people (id_no, name, contact_no, email, photo)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [row.id_no, row.name, row.contact_no, row.email, row.photo]
      );
      await client.query("UPDATE team_members SET person_id = $1 WHERE id = $2", [person.id, row.id]);
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function seedIfEmpty() {
  const { rows } = await db.query("SELECT COUNT(*)::int AS count FROM team_members");
  if (rows[0].count > 0) return;

  const teams = await getTeams();
  const firstTeam = teams[0];
  if (!firstTeam) return;

  const DEFAULT_MEMBERS = [
    { id_no: "EMP-001", name: "TEAM_MEMBER_1_NAME", title: "TEAM_MEMBER_1_TITLE" },
    { id_no: "EMP-002", name: "TEAM_MEMBER_2_NAME", title: "TEAM_MEMBER_2_TITLE" },
  ];

  for (const m of DEFAULT_MEMBERS) {
    await db.query(
      `INSERT INTO team_members (id_no, name, title, team_id, active)
       VALUES ($1, $2, $3, $4, true)`,
      [m.id_no, m.name, m.title, firstTeam.id]
    );
  }
  // New rows above have no person_id yet — the next ensureTable() call's backfill picks them
  // up, same as any other legacy row. Fine to leave for that rather than duplicating the
  // person-creation logic here.
}

// Admin list — every membership (active and inactive), with the person's own fields joined in
// under their original field names (name/contact_no/email/photo/id_no) so every page that reads
// a "member" row didn't need to change when those columns moved to the people table.
export async function getTeamMembers() {
  await ensureTable();
  await seedIfEmpty();
  const { rows } = await db.query(`
    SELECT tm.id, tm.title, tm.service_join_date, tm.service_end_date, tm.team_id,
           tm.active, tm.show_on_home, tm.is_former, tm.person_id, tm.display_order,
           tm.created_at, tm.updated_at,
           p.id_no, p.name, p.contact_no, p.email, p.photo,
           t.name AS team_name
    FROM team_members tm
    LEFT JOIN people p ON p.id = tm.person_id
    LEFT JOIN teams t ON t.id = tm.team_id
    ORDER BY t.display_order ASC NULLS LAST, tm.display_order ASC, p.name ASC
  `);
  return rows;
}

export async function getTeamMember(id) {
  await ensureTable();
  const { rows } = await db.query(
    `SELECT tm.id, tm.title, tm.service_join_date, tm.service_end_date, tm.team_id,
            tm.active, tm.show_on_home, tm.is_former, tm.person_id, tm.display_order,
            tm.created_at, tm.updated_at,
            p.id_no, p.name, p.contact_no, p.email, p.photo
     FROM team_members tm
     LEFT JOIN people p ON p.id = tm.person_id
     WHERE tm.id = $1`,
    [id]
  );
  return rows[0] || null;
}

// personId identifies an existing person (lib/people.js) — this file no longer creates people
// itself; pick or create one at /admin/people first, then assign them to a team here.
// True if this person already holds an active membership on this team — excludeId lets
// updateTeamMember check "would this edit collide with a DIFFERENT row" rather than always
// tripping on the row being edited itself. No DB-level unique constraint for this: a
// partial-unique index would refuse to create over any pre-existing duplicate rows already in
// production (unverifiable from here), taking the whole table down on every request rather than
// just leaving the constraint unenforced — an application-level check is just as authoritative
// (still fully server-side, unbypassable by the client) without that risk.
async function hasActiveDuplicateMembership(personId, teamId, excludeId) {
  const { rows } = await db.query(
    `SELECT id FROM team_members
     WHERE person_id = $1 AND team_id = $2 AND active = true AND id IS DISTINCT FROM $3
     LIMIT 1`,
    [personId, teamId, excludeId || null]
  );
  return rows.length > 0;
}

// Returns false (and creates nothing) if this person already has an active membership on this
// team — callers (see team-members/actions.js) treat that the same as any other invalid
// submission, matching this file's existing "silently no-op on bad input" convention.
export async function createTeamMember({
  personId,
  title,
  serviceJoinDate,
  serviceEndDate,
  teamId,
  active,
  showOnHome,
  isFormer,
  displayOrder,
}) {
  await ensureTable();
  if (active && (await hasActiveDuplicateMembership(personId, teamId))) return false;
  await db.query(
    `INSERT INTO team_members
       (person_id, title, service_join_date, service_end_date, team_id, active, show_on_home, is_former, display_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      personId,
      title || null,
      serviceJoinDate || null,
      serviceEndDate || null,
      teamId || null,
      active,
      showOnHome,
      isFormer || false,
      displayOrder || 0,
    ]
  );
  return true;
}

export async function updateTeamMember(
  id,
  { personId, title, serviceJoinDate, serviceEndDate, teamId, active, showOnHome, isFormer, displayOrder }
) {
  await ensureTable();
  if (active && (await hasActiveDuplicateMembership(personId, teamId, id))) return false;
  await db.query(
    `UPDATE team_members
     SET person_id = $1, title = $2, service_join_date = $3, service_end_date = $4, team_id = $5,
         active = $6, show_on_home = $7, is_former = $8, display_order = $9, updated_at = now()
     WHERE id = $10`,
    [
      personId,
      title || null,
      serviceJoinDate || null,
      serviceEndDate || null,
      teamId || null,
      active,
      showOnHome,
      isFormer || false,
      displayOrder || 0,
      id,
    ]
  );
  return true;
}

export async function deleteTeamMember(id) {
  await ensureTable();
  await db.query("DELETE FROM team_members WHERE id = $1", [id]);
}

function groupByTeam(rows) {
  const teamsMap = new Map();
  for (const row of rows) {
    if (!teamsMap.has(row.team_id)) {
      teamsMap.set(row.team_id, { id: row.team_id, name: row.team_name, members: [] });
    }
    teamsMap.get(row.team_id).members.push({
      id: row.member_id,
      name: row.member_name,
      title: row.member_title,
      photo: row.member_photo,
    });
  }
  return [...teamsMap.values()];
}

const GROUPED_MEMBER_SELECT = `
  SELECT t.id AS team_id, t.name AS team_name, t.display_order,
         tm.id AS member_id, p.name AS member_name, tm.title AS member_title, p.photo AS member_photo
  FROM teams t
  JOIN team_members tm ON tm.team_id = t.id
  JOIN people p ON p.id = tm.person_id
  WHERE tm.active = true
`;

// Home page "Meet our team" section — only teams AND members that have both opted in via
// "Show on home", only active members, and never a former team/member (belt-and-suspenders: an
// admin would normally also flip "Show on home" off, but the home page should never show a
// former committee regardless). Current and former rosters live on the full /team page via
// getCurrentTeamsWithMembers/getFormerTeamsWithMembers below.
export async function getActiveTeamsWithMembers() {
  await ensureTable();
  await seedIfEmpty();
  const { rows } = await db.query(`
    ${GROUPED_MEMBER_SELECT}
      AND tm.show_on_home = true AND tm.is_former = false
      AND t.show_on_home = true AND t.is_former = false
    ORDER BY t.display_order ASC, t.id ASC, tm.display_order ASC, p.name ASC
  `);
  return groupByTeam(rows);
}

// Full /team page's default "Current Team" view — every non-former team (regardless of "show
// on home"), every active non-former member (regardless of "show on home"). A member counts as
// former if EITHER their own is_former flag is set (left early, rare) OR their team's is_former
// is set (the whole committee's term ended) — see getFormerTeamsWithMembers below for the
// complementary query. Mirrors the "recent slice on home, full list on its own page" pattern
// used by Blog/News & Events/Gallery, except the "slice" here is opt-in per team/member rather
// than purely the most recent N.
export async function getCurrentTeamsWithMembers() {
  await ensureTable();
  await seedIfEmpty();
  const { rows } = await db.query(`
    ${GROUPED_MEMBER_SELECT}
      AND t.is_former = false AND tm.is_former = false
    ORDER BY t.display_order ASC, t.id ASC, tm.display_order ASC, p.name ASC
  `);
  return groupByTeam(rows);
}

// Full /team page's "Former <Team Name>" side-nav entries — one group per team that has at
// least one effectively-former member, whether that's because the whole team retired
// (t.is_former) or just one person left early (tm.is_former). A team with zero former members
// simply produces no group here, so it never appears in the nav.
export async function getFormerTeamsWithMembers() {
  await ensureTable();
  await seedIfEmpty();
  const { rows } = await db.query(`
    ${GROUPED_MEMBER_SELECT}
      AND (t.is_former = true OR tm.is_former = true)
    ORDER BY t.display_order ASC, t.id ASC, tm.display_order ASC, p.name ASC
  `);
  return groupByTeam(rows);
}
