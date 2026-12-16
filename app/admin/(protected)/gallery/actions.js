"use server";

import { requireAdmin } from "@/lib/requireAdmin";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createPhoto, updatePhoto, deletePhoto, getPhoto } from "@/lib/gallery";
import { uploadImage, deleteImage } from "@/lib/blob";

function parseTags(value) {
  return [
    ...new Set(
      (value || "")
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
    ),
  ];
}

function readForm(formData) {
  return {
    caption: formData.get("caption")?.toString().trim() || "",
    photoDate: formData.get("photoDate")?.toString().trim() || null,
    tags: parseTags(formData.get("tags")?.toString()),
  };
}

export async function createPhotoAction(formData) {
  await requireAdmin();
  const data = readForm(formData);

  const image = await uploadImage(formData.get("imageFile"), "gallery");
  if (!image) return;
  data.image = image;
  data.aspectRatio = formData.get("imageFileRatio")?.toString() || "1:1";

  await createPhoto(data);

  revalidatePath("/");
  revalidatePath("/gallery");
  revalidatePath("/admin/gallery");
  redirect("/admin/gallery");
}

export async function updatePhotoAction(id, formData) {
  await requireAdmin();
  const data = readForm(formData);

  const existing = await getPhoto(id);
  const uploaded = await uploadImage(formData.get("imageFile"), "gallery");
  if (uploaded) {
    await deleteImage(existing?.image);
    data.image = uploaded;
    data.aspectRatio = formData.get("imageFileRatio")?.toString() || "1:1";
  } else {
    data.image = existing?.image;
    data.aspectRatio = existing?.aspect_ratio;
  }
  if (!data.image) return;

  await updatePhoto(id, data);

  revalidatePath("/");
  revalidatePath("/gallery");
  revalidatePath("/admin/gallery");
  redirect("/admin/gallery");
}

export async function deletePhotoAction(formData) {
  await requireAdmin();
  const id = formData.get("id");
  if (!id) return;

  const existing = await getPhoto(id);
  await deleteImage(existing?.image);
  await deletePhoto(id);

  revalidatePath("/");
  revalidatePath("/gallery");
  revalidatePath("/admin/gallery");
  redirect("/admin/gallery");
}
