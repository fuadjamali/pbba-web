// Pure helpers for the shared top menu, safe to use in the browser (no database imports).

// A menu link such as "#about" points at a home page section, so from any other page it has to
// go to the home page first. "#contact" is the footer, which every page with the menu has.
export function resolveNavHref(href, pathname) {
  if (!href?.startsWith("#") || href === "#contact" || pathname === "/") return href;
  return `/${href}`;
}

// Whether a menu link is the page being viewed. Home and section links are never marked.
export function isCurrentPage(href, pathname) {
  if (!href?.startsWith("/") || href === "/" || href.startsWith("/#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}
