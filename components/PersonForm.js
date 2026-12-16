"use client";

import Link from "next/link";
import ImageFileInput from "@/components/ImageFileInput";

const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none";

// No database-level unique constraint on name — two different people can genuinely share one
// (e.g. two members both named "Mohammed Ahmed"), so this can't be a hard block. But the whole
// point of splitting people out from team memberships was to avoid accidentally re-creating
// someone who already exists instead of reusing them, so a same-name match on submit gets a
// confirm() prompt instead of silently sailing through. `existingNames` excludes the person
// being edited (if any), so saving them unchanged never warns against themselves.
export default function PersonForm({ action, person, existingNames, submitLabel }) {
  function handleSubmit(e) {
    const name = e.currentTarget.elements.name.value.trim().toLowerCase();
    const isDuplicate = existingNames.some((n) => n.trim().toLowerCase() === name);
    if (isDuplicate) {
      const proceed = window.confirm(
        `A person named "${e.currentTarget.elements.name.value.trim()}" already exists. Create another anyway? (Choose Cancel if you meant to reuse the existing person instead.)`
      );
      if (!proceed) {
        e.preventDefault();
      }
    }
  }

  return (
    <form action={action} onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label className="block text-sm font-medium text-foreground">Name</label>
        <input
          type="text"
          name="name"
          required
          defaultValue={person?.name}
          placeholder="Full name"
          className={fieldClass}
        />
      </div>

      <ImageFileInput
        name="photoFile"
        label="Photo"
        currentImage={person?.photo}
        previewClassName="mt-2 h-24 w-24 rounded-full border border-border object-cover"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-foreground">ID No</label>
          <input
            type="text"
            name="idNo"
            defaultValue={person?.id_no}
            placeholder="EMP-001"
            className={fieldClass}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground">Contact number</label>
          <input
            type="text"
            name="contactNo"
            defaultValue={person?.contact_no}
            className={fieldClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground">Email</label>
        <input type="email" name="email" defaultValue={person?.email} className={fieldClass} />
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          {submitLabel}
        </button>
        <Link
          href="/admin/people"
          className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface-alt"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
