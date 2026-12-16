import Link from "next/link";
import ImageFileInput from "@/components/ImageFileInput";

const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none";

function toDateInputValue(date) {
  if (!date) return "";
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export default function GalleryPhotoForm({ action, photo, submitLabel }) {
  return (
    <form action={action} className="mt-6 space-y-4">
      <ImageFileInput
        name="imageFile"
        label="Image"
        currentImage={photo?.image}
        required={!photo}
        helpText={
          photo
            ? undefined
            : "Required. Crop to portrait (9:16) or landscape (16:9) — the gallery displays each photo in that shape."
        }
        cropAspectRatio="9:16"
        allowedRatioKeys={["9:16", "16:9"]}
      />

      <div>
        <label className="block text-sm font-medium text-foreground">Caption</label>
        <input
          type="text"
          name="caption"
          defaultValue={photo?.caption}
          placeholder="Short caption shown under the photo"
          className={fieldClass}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground">Date</label>
        <input
          type="date"
          name="photoDate"
          defaultValue={toDateInputValue(photo?.photo_date)}
          className={fieldClass}
        />
        <p className="mt-1 text-xs text-muted">
          The gallery sorts photos by this date, latest first. Leave blank to use today.
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground">Tags</label>
        <input
          type="text"
          name="tags"
          defaultValue={(photo?.tags || []).join(", ")}
          placeholder="e.g. cricket, workshop, canoe lake"
          className={fieldClass}
        />
        <p className="mt-1 text-xs text-muted">
          Comma-separated. Powers the tag filter pills on the public gallery.
        </p>
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          {submitLabel}
        </button>
        <Link
          href="/admin/gallery"
          className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface-alt"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
