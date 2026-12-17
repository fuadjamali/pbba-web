"use client";

import { useActionState } from "react";
import { updateMembershipFormTextAction } from "@/app/admin/(protected)/applications/actions";

const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none";

const FIELDS = [
  { name: "intro", label: "Introduction", rows: 6 },
  { name: "benefits", label: "Benefits (one per line)", rows: 4 },
  { name: "terms", label: "Terms shown under the tick box", rows: 8 },
];

export default function MembershipTextForm({ text }) {
  const [state, formAction, pending] = useActionState(updateMembershipFormTextAction, {});

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <div>
        <label htmlFor="join-heading" className="text-sm font-medium text-foreground">
          Heading
        </label>
        <input
          id="join-heading"
          name="heading"
          required
          maxLength={255}
          defaultValue={text.heading}
          className={fieldClass}
        />
      </div>

      {FIELDS.map((field) => (
        <div key={field.name}>
          <label htmlFor={`join-${field.name}`} className="text-sm font-medium text-foreground">
            {field.label}
          </label>
          <textarea
            id={`join-${field.name}`}
            name={field.name}
            rows={field.rows}
            defaultValue={text[field.name]}
            className={fieldClass}
          />
        </div>
      ))}

      {state?.error && <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>}
      {state?.success && (
        <p className="text-sm text-green-600 dark:text-green-400">{state.success}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
