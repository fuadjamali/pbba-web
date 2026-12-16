import { getNavTree } from "@/lib/navItems";
import { isPublicPathEnabled } from "@/lib/plan";

// Drops any menu item (or child of a group) whose feature is
// switched off, and drops a group entirely if every one of its children got filtered out — same
// pattern as the admin nav's filterNav in app/admin/(protected)/layout.js.
export async function getSiteNav(moduleStates, contactInfo) {
  const isEnabledHref = (href) =>
    href === "#contact-info" ? contactInfo.enabled : isPublicPathEnabled(href, moduleStates);
  const tree = await getNavTree();
  return tree
    .map((item) => {
      if (!item.children) return item;
      const children = item.children.filter((child) => isEnabledHref(child.href));
      return children.length > 0 ? { ...item, children } : null;
    })
    .filter((item) => item && (item.children || isEnabledHref(item.href)));
}
