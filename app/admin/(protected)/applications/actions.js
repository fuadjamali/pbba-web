"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/requireAdmin";
import { deleteApplication, updateMembershipFormText } from "@/lib/membershipApplications";

export async function deleteApplicationAction(formData) {
  await requireAdmin();
  const id = parseInt(formData.get("id"), 10);
  if (!id) return;

  await deleteApplication(id);
  revalidatePath("/admin/applications");
}

export async function updateMembershipFormTextAction(_previous, formData) {
  await requireAdmin();
  const read = (name) => formData.get(name)?.toString().replace(/\r\n/g, "\n").trim() || "";
  const data = {
    heading: read("heading"),
    intro: read("intro"),
    benefits: read("benefits"),
    terms: read("terms"),
  };
  if (!data.heading || !data.intro || !data.terms) {
    return { error: "Heading, introduction and terms are required." };
  }
  if (data.heading.length > 255) return { error: "The heading is too long." };

  await updateMembershipFormText(data);
  revalidatePath("/", "layout");
  return { success: "Saved." };
}
