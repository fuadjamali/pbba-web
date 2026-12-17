"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/requireAdmin";
import { deleteImage, uploadImage } from "@/lib/blob";
import { getBangladeshInfo, PHOTO_SLOTS, updateBangladeshInfo } from "@/lib/bangladesh";

export async function updateBangladeshAction(_previous, formData) {
  await requireAdmin();
  const heading = formData.get("heading")?.toString().trim().slice(0, 255);
  if (!heading) return { error: "Heading can't be empty." };

  const existing = await getBangladeshInfo();
  // Each picture is kept, replaced by a new upload, or removed.
  async function next(current, field, removeField) {
    const uploaded = await uploadImage(formData.get(field), "bangladesh");
    if (!uploaded && formData.get(removeField) !== "on") return current || null;
    if (current) await deleteImage(current);
    return uploaded;
  }

  const mapImage = await next(existing.map_image, "mapFile", "removeMap");
  const photos = [];
  for (let i = 0; i < PHOTO_SLOTS; i += 1) {
    const photo = await next(existing.photos[i], `photoFile${i}`, `removePhoto${i}`);
    if (photo) photos.push(photo);
  }

  await updateBangladeshInfo({
    heading,
    body: formData.get("body")?.toString().replace(/\r\n/g, "\n").trim(),
    mapImage,
    photos,
  });
  revalidatePath("/");
  revalidatePath("/admin/bangladesh");
  return { success: "Saved." };
}
