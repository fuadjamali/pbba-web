import Link from "next/link";
import PersonSelect from "@/components/PersonSelect";

const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none";

function toDateInputValue(date) {
  if (!date) return "";
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

// A "team member" here is one team *membership* (person + team + role + dates), not the person
// themselves — see lib/people.js. Picking an existing person rather than re-typing their name/
// photo/contact lets the same person be assigned to more than one team (e.g. this year's
// Executive Committee and last year's, now Former) without duplicating their record.
export default function TeamMemberForm({ action, member, teams, people, returnTeam, submitLabel }) {
  const cancelHref = returnTeam
    ? `/admin/team-members?team=${encodeURIComponent(returnTeam)}`
    : "/admin/team-members";

  return (
    <form action={action} className="mt-6 space-y-4">
      {returnTeam && <input type="hidden" name="returnTeam" value={returnTeam} />}
      <div>
        <label className="block text-sm font-medium text-foreground">Person</label>
        <div className="mt-1">
          <PersonSelect people={people} defaultValue={member?.person_id} required />
        </div>
        <p className="mt-1 text-xs text-muted">
          Not listed yet?{" "}
          <Link href="/admin/people/new" className="underline">
            Add a new person
          </Link>{" "}
          first, then come back here.
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground">Team</label>
        <select name="teamId" required defaultValue={member?.team_id ?? ""} className={fieldClass}>
          <option value="" disabled>
            Select a team
          </option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-foreground">Title / role</label>
          <input
            type="text"
            name="title"
            defaultValue={member?.title}
            placeholder="Job title for this team"
            className={fieldClass}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground">Display order</label>
          <input
            type="number"
            name="displayOrder"
            defaultValue={member?.display_order ?? 0}
            className={fieldClass}
          />
          <p className="mt-1 text-xs text-muted">Lower numbers show first within this team.</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-foreground">Service join date</label>
          <input
            type="date"
            name="serviceJoinDate"
            defaultValue={toDateInputValue(member?.service_join_date)}
            className={fieldClass}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground">Service end date</label>
          <input
            type="date"
            name="serviceEndDate"
            defaultValue={toDateInputValue(member?.service_end_date)}
            className={fieldClass}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
        <input
          type="checkbox"
          name="active"
          defaultChecked={member?.active ?? true}
          className="h-4 w-4 rounded border-border"
        />
        Active (unchecking removes them from the site entirely)
      </label>

      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
        <input
          type="checkbox"
          name="showOnHome"
          defaultChecked={member?.show_on_home ?? true}
          className="h-4 w-4 rounded border-border"
        />
        Show on home page
      </label>
      <p className="-mt-3 text-xs text-muted">
        Requires both this and Active, and the parent team&apos;s own &quot;Show on home&quot;.
        Otherwise this member only appears on the full{" "}
        <a href="/team" className="underline">
          /team
        </a>{" "}
        page.
      </p>

      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
        <input
          type="checkbox"
          name="isFormer"
          defaultChecked={member?.is_former ?? false}
          className="h-4 w-4 rounded border-border"
        />
        Former member (left before the team&apos;s term ended)
      </label>
      <p className="-mt-3 text-xs text-muted">
        Moves just this person to their team&apos;s &quot;Former&quot; section on /team, without
        affecting the rest of the team. For a whole committee stepping down together, use that
        team&apos;s own Former flag instead (in{" "}
        <Link href="/admin/team" className="underline">
          Teams
        </Link>
        ).
      </p>

      <div className="flex gap-3">
        <button
          type="submit"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          {submitLabel}
        </button>
        <a
          href={cancelHref}
          className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface-alt"
        >
          Cancel
        </a>
      </div>
    </form>
  );
}
