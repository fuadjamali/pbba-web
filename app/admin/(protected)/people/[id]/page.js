import Link from "next/link";
import { notFound } from "next/navigation";
import { getPerson } from "@/lib/people";
import { getTeamMembers } from "@/lib/teamMembers";
import DetailField from "@/components/DetailField";

export const dynamic = "force-dynamic";

export default async function AdminPersonDetailPage({ params }) {
  const { id } = await params;
  const [person, memberships] = await Promise.all([getPerson(id), getTeamMembers()]);

  if (!person) {
    notFound();
  }

  const teamMemberships = memberships.filter((m) => m.person_id === person.id);

  return (
    <div className="w-full max-w-2xl px-6">
      <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-foreground">{person.name}</h1>
          <div className="flex gap-2">
            <a
              href={`/admin/people/${person.id}/edit`}
              className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-alt"
            >
              Edit
            </a>
            <Link href="/admin/people" className="self-center text-sm font-medium text-muted hover:underline">
              &larr; Back to people
            </Link>
          </div>
        </div>

        {person.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={person.photo}
            alt=""
            className="mt-6 h-24 w-24 rounded-full border border-border object-cover"
          />
        )}

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <DetailField label="ID No" value={person.id_no} />
          <DetailField label="Contact number" value={person.contact_no} />
          <DetailField label="Email" value={person.email} />
        </div>

        <div className="mt-6 border-t border-border pt-4">
          <p className="text-sm font-semibold text-foreground">Team memberships</p>
          {teamMemberships.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              Not assigned to any team yet — add one at{" "}
              <Link href="/admin/team-members/new" className="underline">
                Team Members
              </Link>
              .
            </p>
          ) : (
            <ul className="mt-2 space-y-1 text-sm text-muted">
              {teamMemberships.map((m) => (
                <li key={m.id}>
                  <a href={`/admin/team-members/${m.id}`} className="underline">
                    {m.team_name || "No team"}
                  </a>
                  {m.title ? ` — ${m.title}` : ""}
                  {m.is_former ? " (Former)" : ""}
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="mt-6 border-t border-border pt-4 text-xs text-muted">
          Added {new Date(person.created_at).toLocaleString()} · Updated{" "}
          {new Date(person.updated_at).toLocaleString()}
        </p>
      </div>
    </div>
  );
}
