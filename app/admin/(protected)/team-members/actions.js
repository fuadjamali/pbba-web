"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createTeamMember, updateTeamMember, deleteTeamMember } from "@/lib/teamMembers";

function readForm(formData) {
  return {
    personId: formData.get("personId") ? parseInt(formData.get("personId"), 10) : null,
    title: formData.get("title")?.toString().trim() || "",
    serviceJoinDate: formData.get("serviceJoinDate")?.toString().trim() || "",
    serviceEndDate: formData.get("serviceEndDate")?.toString().trim() || "",
    teamId: formData.get("teamId") ? parseInt(formData.get("teamId"), 10) : null,
    active: formData.get("active") === "on",
    showOnHome: formData.get("showOnHome") === "on",
    isFormer: formData.get("isFormer") === "on",
    displayOrder: parseInt(formData.get("displayOrder"), 10) || 0,
  };
}

export async function createTeamMemberAction(formData) {
  const data = readForm(formData);
  if (!data.personId || !data.teamId) return;

  await createTeamMember(data);

  revalidatePath("/");
  revalidatePath("/team");
  revalidatePath("/admin/team-members");
  revalidatePath("/admin/team");
  redirect("/admin/team-members");
}

export async function updateTeamMemberAction(id, formData) {
  const data = readForm(formData);
  if (!data.personId || !data.teamId) return;

  await updateTeamMember(id, data);

  revalidatePath("/");
  revalidatePath("/team");
  revalidatePath("/admin/team-members");
  revalidatePath("/admin/team");
  redirect("/admin/team-members");
}

export async function deleteTeamMemberAction(formData) {
  const id = formData.get("id");
  if (!id) return;

  // The person themselves isn't touched — this only removes the membership row (deleting the
  // person, with all their memberships, happens at /admin/people instead).
  await deleteTeamMember(id);

  revalidatePath("/");
  revalidatePath("/team");
  revalidatePath("/admin/team-members");
  revalidatePath("/admin/team");
  redirect("/admin/team-members");
}
