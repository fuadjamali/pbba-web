"use client";

import { useActionState } from "react";
import ImageFileInput from "@/components/ImageFileInput";
import { updateBangladeshAction } from "@/app/admin/(protected)/bangladesh/actions";

const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none";

function Picture({ name, removeName, label, current }) {
  return (
    <div>
      <ImageFileInput
        name={name}
        label={label}
        currentImage={current}
        previewClassName="mt-2 h-24 w-36 rounded-lg border border-border object-cover"
      />
      {current && (
        <label className="mt-1 flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" name={removeName} className="h-4 w-4 rounded border-border" />
          Remove this picture
        </label>
      )}
    </div>
  );
}

export default function BangladeshForm({ info, photoSlots }) {
  const [state, formAction, pending] = useActionState(updateBangladeshAction, {});

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div>
        <label htmlFor="bd-heading" className="text-sm font-medium text-foreground">Heading</label>
        <input id="bd-heading" name="heading" required maxLength={255} defaultValue={info.heading} className={fieldClass} />
      </div>
      <div>
        <label htmlFor="bd-body" className="text-sm font-medium text-foreground">Text</label>
        <textarea id="bd-body" name="body" rows={4} defaultValue={info.body || ""} className={fieldClass} />
        <p className="mt-1 text-xs text-muted">The section is hidden while this is empty.</p>
      </div>
      <Picture name="mapFile" removeName="removeMap" label="Map" current={info.map_image} />
      {Array.from({ length: photoSlots }, (_, i) => (
        <Picture
          key={info.photos[i] || i}
          name={`photoFile${i}`}
          removeName={`removePhoto${i}`}
          label={`Photo ${i + 1}`}
          current={info.photos[i]}
        />
      ))}

      {state?.error && <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>}
      {state?.success && <p className="text-sm text-green-600 dark:text-green-400">{state.success}</p>}

      <button type="submit" disabled={pending} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
