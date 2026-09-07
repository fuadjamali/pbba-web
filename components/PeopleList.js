"use client";

import { useState } from "react";
import { IconSearch } from "@tabler/icons-react";
import DeleteButton from "@/components/DeleteButton";

const fieldClass =
  "w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-3 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none";

// `people` already carries each person's `teamNames` (computed server-side in page.js from the
// team_members join, since that's not part of the people table itself). Filtering is plain
// client-side substring matching on name — the directory is small enough that a server round
// trip per keystroke would be pure overhead.
export default function PeopleList({ people, deleteAction }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = q ? people.filter((p) => p.name.toLowerCase().includes(q)) : people;

  return (
    <>
      <div className="relative mt-6">
        <IconSearch size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name..."
          className={fieldClass}
        />
      </div>

      {people.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No people yet.</p>
      ) : filtered.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No people match &quot;{query}&quot;.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {filtered.map((person) => (
            <div
              key={person.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border p-4"
            >
              <div className="flex items-center gap-3">
                {person.photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={person.photo} alt="" className="h-10 w-10 rounded-full object-cover" />
                )}
                <div>
                  <p className="font-semibold text-foreground">{person.name}</p>
                  <p className="text-sm text-muted">
                    {person.teamNames.length > 0 ? person.teamNames.join(", ") : "No team memberships"}
                    {person.id_no ? ` · ${person.id_no}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <a
                  href={`/admin/people/${person.id}`}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-alt"
                >
                  View
                </a>
                <a
                  href={`/admin/people/${person.id}/edit`}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-alt"
                >
                  Edit
                </a>
                <form action={deleteAction}>
                  <input type="hidden" name="id" value={person.id} />
                  <DeleteButton
                    confirmMessage={
                      person.teamNames.length > 0
                        ? `Delete "${person.name}"? This will also remove their ${person.teamNames.length} team membership(s). This can't be undone.`
                        : `Delete "${person.name}"? This can't be undone.`
                    }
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
