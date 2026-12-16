"use server";

import { requireAdmin } from "@/lib/requireAdmin";
import { revalidatePath } from "next/cache";
import { updateSectionHeading, SECTION_DEFS } from "@/lib/sectionHeadings";

export async function updateSectionHeadingAction(prevState, formData) {
  await requireAdmin();
  const key = formData.get("key")?.toString();
  if (!SECTION_DEFS.some((s) => s.key === key)) {
    return { error: "Unknown section." };
  }

  const heading = formData.get("heading")?.toString().trim();
  if (!heading) {
    return { error: "Heading can't be empty." };
  }

  await updateSectionHeading(key, {
    heading,
    subheading: formData.get("subheading")?.toString().trim(),
  });

  // getSectionHeadings() also backs the standalone blog/gallery/news-events/team pages'
  // own headings (each imports it directly, not just via the home page's section render) —
  // revalidating only "/" left those four showing stale text until ISR's own 3600s window
  // expired, same class of bug the Fill-browser-width toggle had before it revalidated all
  // four pages too.
  revalidatePath("/", "layout");
  revalidatePath("/blog");
  revalidatePath("/gallery");
  revalidatePath("/news-events");
  revalidatePath("/team");
  revalidatePath("/admin/section-text");

  return { success: `${heading} saved.` };
}
