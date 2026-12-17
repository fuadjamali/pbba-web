"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/requireAdmin";
import { deleteImage, uploadImage } from "@/lib/blob";
import {
  createEndorsement,
  deleteEndorsement,
  getEndorsement,
  updateEndorsement,
} from "@/lib/endorsements";

function readForm(formData) {
  const text = (name) => formData.get(name)?.toString().trim() || "";
  return {
    name: text("name").slice(0, 255),
    jobTitle: text("jobTitle").slice(0, 255),
    organisation: text("organisation").slice(0, 255),
    quote: text("quote"),
    displayOrder: parseInt(formData.get("displayOrder"), 10) || 0,
  };
}

function done() {
  revalidatePath("/");
  revalidatePath("/admin/endorsements");
  redirect("/admin/endorsements");
}

export async function createEndorsementAction(formData) {
  await requireAdmin();
  const data = readForm(formData);
  if (!data.name || !data.quote) return;

  data.photo = await uploadImage(formData.get("photoFile"), "endorsements");
  await createEndorsement(data);
  done();
}

export async function updateEndorsementAction(id, formData) {
  await requireAdmin();
  const data = readForm(formData);
  if (!data.name || !data.quote) return;

  const existing = await getEndorsement(id);
  if (!existing) return;
  const uploaded = await uploadImage(formData.get("photoFile"), "endorsements");
  if (uploaded) await deleteImage(existing.photo);
  data.photo = uploaded || existing.photo;

  await updateEndorsement(id, data);
  done();
}

export async function deleteEndorsementAction(formData) {
  await requireAdmin();
  const existing = await getEndorsement(formData.get("id"));
  if (!existing) return;

  await deleteImage(existing.photo);
  await deleteEndorsement(existing.id);
  done();
}
