// Single source of truth for this deployment's public-facing base URL — used everywhere an
// absolute URL is needed in SEO output (metadataBase, sitemap.xml, robots.txt, JSON-LD, OG/
// twitter `url` fields). Prefers the admin-set `business.domain` (the client's real-world
// domain, e.g. what they'll eventually point DNS at) over NEXTAUTH_URL (an internal/deployment
// URL — Vercel's own *.vercel.app address in preview/trial deployments, which should never leak
// into public-facing metadata as if it were the canonical address).
export function getSiteUrl(business) {
  if (business?.domain) return `https://${business.domain}`;
  return process.env.NEXTAUTH_URL || "http://localhost:3000";
}

// The address this deployment is actually reachable at right now — always NEXTAUTH_URL, never
// `business.domain`. Used only for building the *default* og:image/twitter:image URL (the
// generated app/opengraph-image.js card): unlike canonical/og:url, which should point at the
// client's real eventual domain even before it's connected, an image URL has to resolve to
// something a crawler can actually fetch today, or link previews show a broken image. A page
// with its own real content photo (a blog post's cover image, already an absolute Blob URL)
// never needs this — only the generic fallback card does.
export function getAssetBaseUrl() {
  return process.env.NEXTAUTH_URL || "http://localhost:3000";
}
