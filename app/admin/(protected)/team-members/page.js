import { getTeamMembers } from "@/lib/teamMembers";
import { deleteTeamMemberAction } from "./actions";
import TeamMembersList from "@/components/TeamMembersList";

export const dynamic = "force-dynamic";

export default async function AdminTeamMembersPage({ searchParams }) {
  const { team } = await searchParams;
  const members = await getTeamMembers();

  const addMemberHref = team ? `/admin/team-members/new?team=${encodeURIComponent(team)}` : "/admin/team-members/new";

  return (
    <div className="w-full max-w-4xl px-6">
      <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-foreground">Team members</h1>
            <p className="mt-1 text-sm text-muted">
              Active members appear on the full{" "}
              <a href="/team" className="underline">
                /team
              </a>{" "}
              page; those with &quot;Show on home&quot; also enabled (and whose team has it
              enabled) additionally appear on the home page.
            </p>
          </div>
          <a
            href={addMemberHref}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Add member
          </a>
        </div>

        <TeamMembersList members={members} deleteAction={deleteTeamMemberAction} initialTeam={team} />
      </div>
    </div>
  );
}
