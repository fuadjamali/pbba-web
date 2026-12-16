import Link from "next/link";
import { getTeams } from "@/lib/teams";
import { getPeople } from "@/lib/people";
import TeamMemberForm from "@/components/TeamMemberForm";
import { createTeamMemberAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewTeamMemberPage({ searchParams }) {
  const { team: returnTeam } = await searchParams;
  const [teams, people] = await Promise.all([getTeams(), getPeople()]);

  // Arriving from a filtered Team Members list (?team=<name>) — preselect that team, since
  // that's almost always why an admin clicked "Add member" from a filtered view.
  const preselectedTeam = returnTeam ? teams.find((t) => t.name === returnTeam) : null;

  return (
    <div className="w-full max-w-lg px-6">
      <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-xl font-bold text-foreground">Add team member</h1>
        {teams.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            Create a team first at{" "}
            <Link href="/admin/team/new" className="underline">
              /admin/team/new
            </Link>
            .
          </p>
        ) : people.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            Add a person first at{" "}
            <Link href="/admin/people/new" className="underline">
              /admin/people/new
            </Link>
            .
          </p>
        ) : (
          <TeamMemberForm
            action={createTeamMemberAction}
            teams={teams}
            people={people}
            member={preselectedTeam ? { team_id: preselectedTeam.id } : undefined}
            returnTeam={returnTeam}
            submitLabel="Create member"
          />
        )}
      </div>
    </div>
  );
}
