"use server";

import { requireAdmin } from "@/lib/requireAdmin";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createStep, updateStep, deleteStep } from "@/lib/howItWorks";

function readForm(formData) {
  return {
    title: formData.get("title")?.toString().trim() || "",
    description: formData.get("description")?.toString().trim() || "",
    icon: formData.get("icon")?.toString() || null,
    displayOrder: parseInt(formData.get("displayOrder"), 10) || 0,
  };
}

export async function createStepAction(formData) {
  await requireAdmin();
  const data = readForm(formData);
  if (!data.title) return;

  await createStep(data);

  revalidatePath("/", "layout");
  revalidatePath("/admin/how-it-works");
  redirect("/admin/how-it-works");
}

export async function updateStepAction(id, formData) {
  await requireAdmin();
  const data = readForm(formData);
  if (!data.title) return;

  await updateStep(id, data);

  revalidatePath("/", "layout");
  revalidatePath("/admin/how-it-works");
  redirect("/admin/how-it-works");
}

export async function deleteStepAction(formData) {
  await requireAdmin();
  const id = formData.get("id");
  if (!id) return;

  await deleteStep(id);

  revalidatePath("/", "layout");
  revalidatePath("/admin/how-it-works");
  redirect("/admin/how-it-works");
}
