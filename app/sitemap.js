import { getPosts } from "@/lib/blog";
import { getProducts } from "@/lib/products";
import { getItems } from "@/lib/newsEvents";
import { getPhotos } from "@/lib/gallery";
import { getModuleStates, isEnabled } from "@/lib/plan";
import { getBusinessInfo } from "@/lib/businessInfo";
import { getSiteUrl } from "@/lib/siteUrl";

export default async function sitemap() {
  const [business, moduleStates] = await Promise.all([getBusinessInfo(), getModuleStates()]);
  const baseUrl = getSiteUrl(business);

  const entries = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
  ];

  if (isEnabled("membership", moduleStates)) {
    entries.push({
      url: `${baseUrl}/membership`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.4,
    });
  }

  if (isEnabled("joinForm", moduleStates)) {
    entries.push({
      url: `${baseUrl}/join`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.7,
    });
  }

  if (isEnabled("products", moduleStates)) {
    const products = await getProducts();
    for (const product of products) {
      entries.push({
        url: `${baseUrl}/products/${product.id}`,
        lastModified: new Date(product.updated_at),
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  }

  if (isEnabled("blog", moduleStates)) {
    entries.push({
      url: `${baseUrl}/blog`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    });

    const posts = await getPosts();
    for (const post of posts) {
      entries.push({
        url: `${baseUrl}/blog/${post.slug}`,
        lastModified: new Date(post.published_date),
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  }

  if (isEnabled("team", moduleStates)) {
    entries.push({
      url: `${baseUrl}/team`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    });
  }

  if (isEnabled("gallery", moduleStates)) {
    const photos = await getPhotos();
    entries.push({
      url: `${baseUrl}/gallery`,
      lastModified: photos[0] ? new Date(photos[0].created_at) : new Date(),
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  if (isEnabled("newsEvents", moduleStates)) {
    entries.push({
      url: `${baseUrl}/news-events`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    });

    const items = await getItems();
    for (const item of items) {
      entries.push({
        url: `${baseUrl}/news-events/${item.slug}`,
        lastModified: new Date(item.published_date),
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  }

  return entries;
}
