"use server";

import { requireAdmin } from "@/lib/requireAdmin";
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

// Carries the Team Members list's "Filter by team" selection back through create/update/delete,
// so finishing any of those doesn't dump the admin back on an unfiltered list — see
// TeamMemberForm.js/TeamMembersList.js for how this hidden field gets set. `error` surfaces a
// blocked duplicate-membership save (see lib/teamMembers.js's hasActiveDuplicateMembership) as
// a banner on the list page rather than a silent no-op.
function redirectPath(formData, error) {
  const params = new URLSearchParams();
  const returnTeam = formData.get("returnTeam")?.toString();
  if (returnTeam) params.set("team", returnTeam);
  if (error) params.set("error", error);
  const query = params.toString();
  return `/admin/team-members${query ? `?${query}` : ""}`;
}

export async function createTeamMemberAction(formData) {
  await requireAdmin();
  const data = readForm(formData);
  if (!data.personId || !data.teamId) return;

  const created = await createTeamMember(data);
  if (!created) {
    redirect(redirectPath(formData, "duplicate"));
  }

  revalidatePath("/");
  revalidatePath("/team");
  revalidatePath("/admin/team-members");
  revalidatePath("/admin/team");
  redirect(redirectPath(formData));
}

export async function updateTeamMemberAction(id, formData) {
  await requireAdmin();
  const data = readForm(formData);
  if (!data.personId || !data.teamId) return;

  const updated = await updateTeamMember(id, data);
  if (!updated) {
    redirect(redirectPath(formData, "duplicate"));
  }

  revalidatePath("/");
  revalidatePath("/team");
  revalidatePath("/admin/team-members");
  revalidatePath("/admin/team");
  redirect(redirectPath(formData));
}

export async function deleteTeamMemberAction(formData) {
  await requireAdmin();
  const id = formData.get("id");
  if (!id) return;

  // The person themselves isn't touched — this only removes the membership row (deleting the
  // person, with all their memberships, happens at /admin/people instead).
  await deleteTeamMember(id);

  revalidatePath("/");
  revalidatePath("/team");
  revalidatePath("/admin/team-members");
  revalidatePath("/admin/team");
  redirect(redirectPath(formData));
}
