"use client";

import { useActionState, useState } from "react";
import { createNavItemAction } from "@/app/admin/(protected)/nav/actions";
import NavDestinationField from "@/components/NavDestinationField";

const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none";

// kind: "group" (new top-level dropdown) | "link" (new top-level plain link) |
// "child" (new link inside an existing group — needs parentId).
export default function NavAddForm({ kind, parentId, submitLabel }) {
  const [state, formAction, pending] = useActionState(createNavItemAction, {});
  // Bumped on every successful add. Remounting the whole form clears its inputs and also resets
  // NavDestinationField's internal "custom link vs. picker" state, which a plain DOM reset
  // doesn't touch, so a form used once for a custom link wouldn't stay stuck in custom-text mode.
  const [formGeneration, setFormGeneration] = useState(0);
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    if (state?.success) setFormGeneration((g) => g + 1);
  }

  return (
    <form key={formGeneration} action={formAction} className="flex flex-wrap items-start gap-2">
      <input type="hidden" name="kind" value={kind} />
      {parentId && <input type="hidden" name="parentId" value={parentId} />}

      <div className="min-w-[9rem] flex-1">
        <input type="text" name="label" required placeholder="Label" className={fieldClass} />
      </div>

      {kind !== "group" && <NavDestinationField />}

      {kind === "link" && (
        <>
          <label className="mt-2 flex items-center gap-1.5 text-xs text-muted">
            <input type="checkbox" name="cta" /> CTA pill
          </label>
          <label className="mt-2 flex items-center gap-1.5 text-xs text-muted">
            <input type="checkbox" name="highlight" /> Highlight
          </label>
        </>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-alt disabled:opacity-50"
      >
        {pending ? "Adding…" : submitLabel}
      </button>

      {state?.error && <p className="w-full text-xs text-red-600 dark:text-red-400">{state.error}</p>}
    </form>
  );
}
