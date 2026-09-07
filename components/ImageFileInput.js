"use client";

import { useEffect, useRef, useState } from "react";
import ImageCropModal from "@/components/ImageCropModal";
import { compressImageFile } from "@/lib/compressImage";

const fieldClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-primary-foreground";

const MAX_BYTES = 4.5 * 1024 * 1024;

function formatMB(bytes) {
  return (bytes / (1024 * 1024)).toFixed(1);
}

// Shared file input for every admin image/logo/photo field. Picking a file opens a crop step
// (components/ImageCropModal.js) before it's attached to this input — "Use this crop" or "Use
// original, uncropped" both end with a File placed into the real <input> via DataTransfer, so
// the surrounding form's existing Server Action submission is completely unchanged; only what
// ends up in the file list differs. Vercel caps a server action's request body at 4.5MB — an
// oversized file is auto-compressed (lib/compressImage.js) rather than rejected, since asking a
// normal user to go compress a phone photo themselves before re-uploading is real friction; the
// error banner below is now only for the rare file that still can't fit after best-effort
// compression.
export default function ImageFileInput({
  name,
  label,
  currentImage,
  required,
  previewClassName = "mt-2 h-24 w-24 rounded-lg border border-border object-cover",
  helpText,
  cropAspectRatio,
  allowedRatioKeys,
}) {
  const [error, setError] = useState("");
  const [compressing, setCompressing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  // Only populated (and only rendered as a hidden field) when the caller restricts the crop
  // ratios via `allowedRatioKeys` — e.g. Gallery, which needs to know whether a photo was
  // cropped portrait (9:16) or landscape (16:9) so the public pages can render a matching box.
  const [chosenRatioKey, setChosenRatioKey] = useState(null);
  // The originally-picked file's object URL, kept separately from previewUrl (which may be a
  // *cropped* blob) so "Edit crop" always re-opens the modal against the untouched original,
  // not a crop of a crop.
  const [rawSrc, setRawSrc] = useState("");
  const [rawFile, setRawFile] = useState(null);
  const [cropping, setCropping] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (rawSrc) URL.revokeObjectURL(rawSrc);
    };
  }, [previewUrl, rawSrc]);

  function setInputFile(file) {
    const dt = new DataTransfer();
    dt.items.add(file);
    inputRef.current.files = dt.files;
  }

  async function handleChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError(`"${file.name}" isn't an image file.`);
      e.target.value = "";
      return;
    }

    let workingFile = file;
    if (file.size > MAX_BYTES) {
      setError("");
      setCompressing(true);
      try {
        workingFile = await compressImageFile(file, MAX_BYTES);
      } finally {
        setCompressing(false);
      }
      if (workingFile.size > MAX_BYTES) {
        setError(
          `"${file.name}" is ${formatMB(file.size)}MB and couldn't be reduced enough automatically — try a smaller photo.`
        );
        e.target.value = "";
        return;
      }
    }

    setError("");
    if (rawSrc) URL.revokeObjectURL(rawSrc);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl("");
    setRawFile(workingFile);
    setRawSrc(URL.createObjectURL(workingFile));
    setCropping(true);
  }

  function handleCropDone(blob, ratioKey) {
    const croppedFile = new File([blob], rawFile.name.replace(/\.\w+$/, ".jpg"), {
      type: "image/jpeg",
    });
    setInputFile(croppedFile);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(blob));
    if (allowedRatioKeys) setChosenRatioKey(ratioKey);
    setCropping(false);
  }

  function handleUseOriginal() {
    setInputFile(rawFile);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(rawSrc);
    setCropping(false);
  }

  const displayImage = previewUrl || currentImage;

  return (
    <div>
      <label className="block text-sm font-medium text-foreground">{label}</label>
      {displayImage && (
        <>
          <img src={displayImage} alt="" className={previewClassName} />
          {previewUrl && (
            <p className="mt-1 flex items-center gap-2 text-xs font-medium text-accent">
              New file — not saved yet
              {rawFile && (
                <button
                  type="button"
                  onClick={() => setCropping(true)}
                  className="font-semibold underline hover:no-underline"
                >
                  Edit crop
                </button>
              )}
            </p>
          )}
        </>
      )}
      <input
        ref={inputRef}
        type="file"
        name={name}
        accept="image/*"
        required={required}
        disabled={compressing}
        onChange={handleChange}
        className={fieldClass}
      />
      {compressing && (
        <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-accent">
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
          Compressing photo to fit the upload limit…
        </p>
      )}
      <p className="mt-1 text-xs text-muted">
        {helpText || (currentImage ? "Choose a file to replace it, or leave blank to keep it." : "Optional.")}{" "}
        Any image format (JPG, PNG, WebP, GIF, SVG) — large photos are automatically resized to
        fit. No fixed pixel size or aspect ratio required.
      </p>
      {error && (
        <p
          role="alert"
          className="mt-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
        >
          {error}
        </p>
      )}

      {allowedRatioKeys && chosenRatioKey && (
        <input type="hidden" name={`${name}Ratio`} value={chosenRatioKey} />
      )}

      {cropping && (
        <ImageCropModal
          imageSrc={rawSrc}
          fileName={rawFile.name}
          onDone={handleCropDone}
          onUseOriginal={handleUseOriginal}
          initialRatioKey={cropAspectRatio}
          allowedRatioKeys={allowedRatioKeys}
        />
      )}
    </div>
  );
}
