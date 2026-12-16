import Link from "next/link";
const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none";

export default function TeamForm({ action, team, submitLabel }) {
  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label className="block text-sm font-medium text-foreground">Team name</label>
        <input
          type="text"
          name="name"
          required
          defaultValue={team?.name}
          placeholder="Leadership"
          className={fieldClass}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground">Description</label>
        <textarea
          name="description"
          rows={3}
          defaultValue={team?.description}
          placeholder="Short description of this team"
          className={fieldClass}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground">Display order</label>
        <input
          type="number"
          name="displayOrder"
          defaultValue={team?.display_order ?? 0}
          className={fieldClass}
        />
      </div>

      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
        <input
          type="checkbox"
          name="showOnHome"
          defaultChecked={team?.show_on_home ?? true}
          className="h-4 w-4 rounded border-border"
        />
        Show on home page
      </label>
      <p className="-mt-3 text-xs text-muted">
        If off, this team (and its members) only appears on the full{" "}
        <a href="/team" className="underline">
          /team
        </a>{" "}
        page, not the home page.
      </p>

      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
        <input
          type="checkbox"
          name="isFormer"
          defaultChecked={team?.is_former ?? false}
          className="h-4 w-4 rounded border-border"
        />
        Former team (whole team has stepped down)
      </label>
      <p className="-mt-3 text-xs text-muted">
        Moves every member of this team to a &quot;Former {team?.name || "..."}&quot; section on
        the /team page&apos;s side nav, regardless of each member&apos;s own Former flag. Use
        this when an entire committee&apos;s term ends; use a member&apos;s own Former flag
        instead for one person leaving early while the team stays current.
      </p>

      <div className="flex gap-3">
        <button
          type="submit"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          {submitLabel}
        </button>
        <Link
          href="/admin/team"
          className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface-alt"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
