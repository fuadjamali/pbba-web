"use server";

import { requireAdmin } from "@/lib/requireAdmin";
import { revalidatePath } from "next/cache";
import { updateContactInfo } from "@/lib/contactInfo";

export async function updateContactInfoAction(formData) {
  await requireAdmin();
  const heading = formData.get("heading")?.toString().trim() || "Contact Us";
  const subheading = formData.get("subheading")?.toString().trim() || "";
  const address = formData.get("address")?.toString().trim() || "";
  const phone = formData.get("phone")?.toString().trim() || "";
  const email = formData.get("email")?.toString().trim() || "";
  const enabled = formData.get("enabled") === "on";

  const offices = formData.get("offices")?.toString().trim().slice(0, 3000);
  await updateContactInfo({ heading, subheading, address, phone, email, enabled, offices });

  // Revalidate immediately rather than waiting for the home page's ISR window.
  revalidatePath("/", "layout");
  revalidatePath("/admin/contact");
}
