"use client";

import { useRouter } from "next/navigation";
import DeleteButton from "@/components/DeleteButton";

const fieldClass =
  "w-full sm:w-64 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none";

// The team filter lives in the URL (?team=...), not local state — a plain useState here reset
// on every full-page navigation (e.g. after creating a new member and redirecting back), which
// is exactly the bug this was written to fix: picking a team, adding a member to it, and
// landing back on an unfiltered list. Every row's View/Edit link, the delete form, and the
// page's own "Add member" link (built in page.js) all carry the current filter forward too, so
// the whole create/edit/delete round trip preserves it.
export default function TeamMembersList({ members, deleteAction, initialTeam }) {
  const router = useRouter();
  const teamFilter = initialTeam || "all";

  const teamOptions = [...new Set(members.map((m) => m.team_name || "No team"))].sort();
  const filtered =
    teamFilter === "all" ? members : members.filter((m) => (m.team_name || "No team") === teamFilter);

  function handleFilterChange(value) {
    const query = value === "all" ? "" : `?team=${encodeURIComponent(value)}`;
    router.replace(`/admin/team-members${query}`);
  }

  function withFilter(href) {
    return teamFilter === "all" ? href : `${href}?team=${encodeURIComponent(teamFilter)}`;
  }

  return (
    <>
      <div className="mt-6">
        <label className="block text-sm font-medium text-foreground">Filter by team</label>
        <select
          value={teamFilter}
          onChange={(e) => handleFilterChange(e.target.value)}
          className={`mt-1 ${fieldClass}`}
        >
          <option value="all">All teams</option>
          {teamOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {members.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No team members yet.</p>
      ) : filtered.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No members in &quot;{teamFilter}&quot;.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {filtered.map((member) => (
            <div
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border p-4"
            >
              <div className="flex items-center gap-3">
                {member.photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={member.photo} alt="" className="h-10 w-10 rounded-full object-cover" />
                )}
                <div>
                  <p className="font-semibold text-foreground">
                    {member.name}
                    {!member.active && (
                      <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                        Inactive
                      </span>
                    )}
                    {member.active && member.is_former && (
                      <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                        Former
                      </span>
                    )}
                    {member.active && member.show_on_home && (
                      <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/40 dark:text-green-400">
                        Home
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-muted">
                    {member.title || "—"} · {member.team_name || "No team"} · order{" "}
                    {member.display_order}
                    {member.id_no ? ` · ${member.id_no}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <a
                  href={withFilter(`/admin/team-members/${member.id}`)}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-alt"
                >
                  View
                </a>
                <a
                  href={withFilter(`/admin/team-members/${member.id}/edit`)}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-alt"
                >
                  Edit
                </a>
                <form action={deleteAction}>
                  <input type="hidden" name="id" value={member.id} />
                  {teamFilter !== "all" && <input type="hidden" name="returnTeam" value={teamFilter} />}
                  <DeleteButton
                    confirmMessage={`Delete "${member.name}"? This can't be undone.`}
                    className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-surface-alt dark:text-red-400"
                  />
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
