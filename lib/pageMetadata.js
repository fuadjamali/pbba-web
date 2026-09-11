import { getBusinessInfo } from "@/lib/businessInfo";
import { getSiteUrl } from "@/lib/siteUrl";

// Shared shape for every list/section page's generateMetadata (Blog, Gallery, News & Events,
// Team, ...) — title/description already come from that page's own admin-editable heading text;
// this just adds the openGraph/twitter/canonical fields every one of them was missing, without
// repeating the same boilerplate five times. No `images` key — every page here falls back to
// the site-wide dynamic card (app/opengraph-image.js).
export async function buildListMetadata({ title, description, path }) {
  const business = await getBusinessInfo();
  const url = `${getSiteUrl(business)}${path}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", title, description, url },
    twitter: { card: "summary_large_image", title, description },
  };
}

// Same, for one piece of content (a blog post, a news/event item) that has its own real photo —
// that photo becomes the actual share image instead of the generic site-wide card, and the type
// is "article" (with a publish date) rather than "website".
export async function buildArticleMetadata({ title, description, path, image, publishedDate }) {
  const business = await getBusinessInfo();
  const url = `${getSiteUrl(business)}${path}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title,
      description,
      url,
      ...(publishedDate && { publishedTime: new Date(publishedDate).toISOString() }),
      ...(image && { images: [image] }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(image && { images: [image] }),
    },
  };
}
