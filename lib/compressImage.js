// Client-side downscale + re-encode that brings an oversized image under Vercel's 4.5MB Server
// Action body cap automatically, instead of asking the user to compress it themselves before
// picking a file. Same canvas-encode approach as lib/cropImage.js's getCroppedImageBlob (that one
// shrinks a crop region; this one shrinks the whole source image before it ever reaches the crop
// step, so both "crop" and "use original, uncropped" end up under the limit).

function createImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", reject);
    image.src = url;
  });
}

function canvasToBlob(canvas, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

const QUALITY_STEPS = [0.9, 0.8, 0.7, 0.6, 0.5];
// Never downscale past this — at some point a smaller file isn't worth an unusably blurry photo;
// the caller falls back to an error for the rare file that still can't fit.
const MIN_EDGE = 800;

// Tries decreasing JPEG quality first, then decreasing dimensions (each pass at 85% of the last),
// until a re-encode fits under maxBytes or the safety floor is hit — returns the smallest
// successful attempt either way so the caller can decide whether it's good enough.
export async function compressImageFile(file, maxBytes) {
  if (file.size <= maxBytes) return file;

  const objectUrl = URL.createObjectURL(file);
  let image;
  try {
    image = await createImage(objectUrl);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  let width = image.width;
  let height = image.height;
  let best = null;

  while (true) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);

    for (const quality of QUALITY_STEPS) {
      const blob = await canvasToBlob(canvas, quality);
      if (!blob) continue;
      if (!best || blob.size < best.size) best = blob;
      if (blob.size <= maxBytes) {
        return new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" });
      }
    }

    if (Math.max(width, height) <= MIN_EDGE) break;
    width *= 0.85;
    height *= 0.85;
  }

  return best ? new File([best], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : file;
}
