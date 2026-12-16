import Link from "next/link";
import { getPeople } from "@/lib/people";
import { getTeamMembers } from "@/lib/teamMembers";
import { deletePersonAction } from "./actions";
import PeopleList from "@/components/PeopleList";

export const dynamic = "force-dynamic";

export default async function AdminPeoplePage() {
  const [people, memberships] = await Promise.all([getPeople(), getTeamMembers()]);

  const membershipsByPerson = memberships.reduce((acc, m) => {
    if (m.person_id) {
      (acc[m.person_id] ||= []).push(m);
    }
    return acc;
  }, {});

  const peopleWithTeams = people.map((person) => ({
    ...person,
    teamNames: (membershipsByPerson[person.id] || []).map((m) => m.team_name),
  }));

  return (
    <div className="w-full max-w-4xl px-6">
      <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-foreground">People</h1>
            <p className="mt-1 text-sm text-muted">
              A person entered once here can be assigned to any number of teams — current and
              former — at{" "}
              <Link href="/admin/team-members" className="underline">
                Team Members
              </Link>
              , without re-entering their name or photo each time.
            </p>
          </div>
          <Link
            href="/admin/people/new"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Add person
          </Link>
        </div>

        <PeopleList people={peopleWithTeams} deleteAction={deletePersonAction} />
      </div>
    </div>
  );
}
