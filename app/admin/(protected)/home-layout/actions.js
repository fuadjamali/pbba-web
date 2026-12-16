"use server";

import { requireAdmin } from "@/lib/requireAdmin";
import { revalidatePath } from "next/cache";
import { setHomeLayout, DEFAULT_SECTION_ORDER, LAYOUT_NAMES } from "@/lib/homeLayout";

export async function updateHomeLayoutAction(prevState, formData) {
  await requireAdmin();
  const requested = formData.get("layoutName")?.toString();
  const layoutName = LAYOUT_NAMES.includes(requested) ? requested : "default";

  let sectionOrder = DEFAULT_SECTION_ORDER;
  if (layoutName === "custom" || layoutName === "sidebar") {
    try {
      const parsed = JSON.parse(formData.get("sectionOrder")?.toString() || "[]");
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return { error: "Something went wrong reading the order — try again." };
      }
      sectionOrder = parsed;
    } catch {
      return { error: "Something went wrong reading the order — try again." };
    }
  }

  const asidePosition = formData.get("asidePosition")?.toString();
  const contentWidth = formData.get("contentWidth")?.toString();
  let asideContent = [];
  try {
    const parsed = JSON.parse(formData.get("asideContent")?.toString() || "[]");
    if (Array.isArray(parsed)) asideContent = parsed;
  } catch {
    // setHomeLayout falls back to DEFAULT_ASIDE_CONTENT for an empty/invalid array.
  }

  await setHomeLayout({ layoutName, sectionOrder, asidePosition, asideContent, contentWidth });

  // contentWidth (Fill browser width) also governs Blog/Gallery/News & Events' <main> width
  // (see those layouts), not just the home page's own sections — revalidate all four.
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath("/gallery");
  revalidatePath("/news-events");
  revalidatePath("/admin/home-layout");

  const messages = {
    custom: "Custom layout saved.",
    sidebar: "Sidebar layout saved.",
    default: "Reset to the default layout.",
  };
  return { success: messages[layoutName] };
}
