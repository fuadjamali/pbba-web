import { getBusinessInfo } from "@/lib/businessInfo";
import { getSiteUrl, getAssetBaseUrl } from "@/lib/siteUrl";

// Shared shape for every list/section page's generateMetadata (Blog, Gallery, News & Events,
// Team, ...) — title/description already come from that page's own admin-editable heading text;
// this just adds the openGraph/twitter/canonical fields every one of them was missing, without
// repeating the same boilerplate five times. `images` is set explicitly (not left to Next's
// automatic file-convention resolution) — see lib/siteUrl.js's getAssetBaseUrl comment for why
// that matters whenever canonical/og:url point at a domain other than where this is actually
// deployed.
export async function buildListMetadata({ title, description, path }) {
  const business = await getBusinessInfo();
  const url = `${getSiteUrl(business)}${path}`;
  const images = [`${getAssetBaseUrl()}/opengraph-image`];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", title, description, url, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

// Same, for one piece of content (a blog post, a news/event item) that has its own real photo —
// that photo becomes the actual share image instead of the generic site-wide card, and the type
// is "article" (with a publish date) rather than "website".
export async function buildArticleMetadata({ title, description, path, image, publishedDate }) {
  const business = await getBusinessInfo();
  const url = `${getSiteUrl(business)}${path}`;
  // The item's own real photo is already an absolute Blob URL, fine as-is; only the fallback
  // (no photo set) needs the explicit-host treatment — see buildListMetadata's comment.
  const images = [image || `${getAssetBaseUrl()}/opengraph-image`];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title,
      description,
      url,
      images,
      ...(publishedDate && { publishedTime: new Date(publishedDate).toISOString() }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images,
    },
  };
}
