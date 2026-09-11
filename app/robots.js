import { getBusinessInfo } from "@/lib/businessInfo";
import { getSiteUrl } from "@/lib/siteUrl";

export default async function robots() {
  const business = await getBusinessInfo();
  const baseUrl = getSiteUrl(business);

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
