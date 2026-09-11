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
