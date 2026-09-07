import { db } from "@/lib/db";
import { ensureTeamsTable, getTeams } from "@/lib/teams";

async function ensureTable() {
  // FK dependency — teams must exist before team_members can reference it.
  await ensureTeamsTable();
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
}

// Admin list — every member (active and inactive), with the parent team name joined in.
export async function getTeamMembers() {
  await ensureTable();
  await seedIfEmpty();
  const { rows } = await db.query(`
    SELECT tm.*, t.name AS team_name
    FROM team_members tm
    LEFT JOIN teams t ON t.id = tm.team_id
    ORDER BY t.display_order ASC NULLS LAST, tm.name ASC
  `);
  return rows;
}

export async function getTeamMember(id) {
  await ensureTable();
  const { rows } = await db.query("SELECT * FROM team_members WHERE id = $1", [id]);
  return rows[0] || null;
}

export async function createTeamMember({
  idNo,
  name,
  title,
  contactNo,
  email,
  serviceJoinDate,
  serviceEndDate,
  teamId,
  active,
  showOnHome,
  photo,
  isFormer,
}) {
  await ensureTable();
  await db.query(
    `INSERT INTO team_members
       (id_no, name, title, contact_no, email, service_join_date, service_end_date, team_id, active, show_on_home, photo, is_former)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [
      idNo || null,
      name,
      title || null,
      contactNo || null,
      email || null,
      serviceJoinDate || null,
      serviceEndDate || null,
      teamId || null,
      active,
      showOnHome,
      photo || null,
      isFormer || false,
    ]
  );
}

export async function updateTeamMember(
  id,
  { idNo, name, title, contactNo, email, serviceJoinDate, serviceEndDate, teamId, active, showOnHome, photo, isFormer }
) {
  await ensureTable();
  await db.query(
    `UPDATE team_members
     SET id_no = $1, name = $2, title = $3, contact_no = $4, email = $5,
         service_join_date = $6, service_end_date = $7, team_id = $8, active = $9,
         show_on_home = $10, photo = $11, is_former = $12, updated_at = now()
     WHERE id = $13`,
    [
      idNo || null,
      name,
      title || null,
      contactNo || null,
      email || null,
      serviceJoinDate || null,
      serviceEndDate || null,
      teamId || null,
      active,
      showOnHome,
      photo || null,
      isFormer || false,
      id,
    ]
  );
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

// Home page "Meet our team" section — only teams AND members that have both opted in via
// "Show on home", only active members, and never a former team/member (belt-and-suspenders:
// an admin would normally also flip "Show on home" off, but the home page should never show
// a former committee regardless). Current and former rosters live on the full /team page via
// getCurrentTeamsWithMembers/getFormerTeamsWithMembers below.
export async function getActiveTeamsWithMembers() {
  await ensureTable();
  await seedIfEmpty();
  const { rows } = await db.query(`
    SELECT t.id AS team_id, t.name AS team_name, t.display_order,
           tm.id AS member_id, tm.name AS member_name, tm.title AS member_title, tm.photo AS member_photo
    FROM teams t
    JOIN team_members tm ON tm.team_id = t.id AND tm.active = true AND tm.show_on_home = true
      AND tm.is_former = false
    WHERE t.show_on_home = true AND t.is_former = false
    ORDER BY t.display_order ASC, t.id ASC, tm.name ASC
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
    SELECT t.id AS team_id, t.name AS team_name, t.display_order,
           tm.id AS member_id, tm.name AS member_name, tm.title AS member_title, tm.photo AS member_photo
    FROM teams t
    JOIN team_members tm ON tm.team_id = t.id AND tm.active = true
      AND t.is_former = false AND tm.is_former = false
    ORDER BY t.display_order ASC, t.id ASC, tm.name ASC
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
    SELECT t.id AS team_id, t.name AS team_name, t.display_order,
           tm.id AS member_id, tm.name AS member_name, tm.title AS member_title, tm.photo AS member_photo
    FROM teams t
    JOIN team_members tm ON tm.team_id = t.id AND tm.active = true
      AND (t.is_former = true OR tm.is_former = true)
    ORDER BY t.display_order ASC, t.id ASC, tm.name ASC
  `);
  return groupByTeam(rows);
}
