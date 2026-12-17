"use server";

import { requireAdmin } from "@/lib/requireAdmin";
import { revalidatePath } from "next/cache";
import { updateBusinessInfo } from "@/lib/businessInfo";

export async function updateBusinessInfoAction(prevState, formData) {
  await requireAdmin();
  const name = formData.get("name")?.toString().trim();
  const tagline = formData.get("tagline")?.toString().trim();
  const description = formData.get("description")?.toString().trim();
  const domain = formData.get("domain")?.toString().trim();
  const copyrightText = formData.get("copyrightText")?.toString().trim();
  const privacyUrl = formData.get("privacyUrl")?.toString().trim();

  if (!name) {
    return { error: "Business name can't be empty." };
  }

  if (copyrightText && copyrightText.length > 255) {
    return { error: "The copyright line is too long." };
  }
  // Only web addresses, so nothing like "javascript:" can end up in a link.
  if (privacyUrl && !/^https?:\/\/\S{1,490}$/i.test(privacyUrl)) {
    return { error: "The privacy policy address must start with https://" };
  }

  await updateBusinessInfo({ name, tagline, description, domain, copyrightText, privacyUrl });

  // The name shows up almost everywhere (browser tab title, every page header, footer
  // copyright, admin header, SEO tags) — revalidate broadly rather than enumerating every path.
  revalidatePath("/", "layout");
  revalidatePath("/admin", "layout");

  return { success: "Business info saved." };
}
