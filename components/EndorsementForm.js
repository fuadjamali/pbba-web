import Link from "next/link";
import ImageFileInput from "@/components/ImageFileInput";

const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none";
const labelClass = "block text-sm font-medium text-foreground";

export default function EndorsementForm({ action, endorsement, submitLabel }) {
  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label className={labelClass}>Name</label>
        <input type="text" name="name" required maxLength={255} defaultValue={endorsement?.name} className={fieldClass} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Job title</label>
          <input type="text" name="jobTitle" maxLength={255} defaultValue={endorsement?.job_title || ""} className={fieldClass} />
        </div>
        <div>
          <label className={labelClass}>Organisation</label>
          <input type="text" name="organisation" maxLength={255} defaultValue={endorsement?.organisation || ""} className={fieldClass} />
        </div>
      </div>
      <div>
        <label className={labelClass}>Quote</label>
        <p className="text-xs text-muted">Without quotation marks; the site adds them.</p>
        <textarea name="quote" rows={6} required defaultValue={endorsement?.quote} className={fieldClass} />
      </div>

      <ImageFileInput
        name="photoFile"
        label="Photo"
        currentImage={endorsement?.photo}
        previewClassName="mt-2 h-24 w-24 rounded-full border border-border object-cover"
      />

      <div>
        <label className={labelClass}>Display order</label>
        <input type="number" name="displayOrder" defaultValue={endorsement?.display_order ?? 0} className={fieldClass} />
      </div>

      <div className="flex gap-3">
        <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">
          {submitLabel}
        </button>
        <Link href="/admin/endorsements" className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface-alt">
          Cancel
        </Link>
      </div>
    </form>
  );
}
