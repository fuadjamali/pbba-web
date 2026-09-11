import { getBusinessInfo } from "@/lib/businessInfo";
import { getBranding } from "@/lib/branding";

export const OG_IMAGE_SIZE = { width: 1200, height: 630 };

// Fetches the uploaded logo (Vercel Blob or any absolute URL) and inlines it as a data URI —
// next/og's Satori renderer can't fetch relative/same-origin URLs at render time the way a
// browser would, so every image it draws has to already be a data: URI or a fully-qualified
// external URL it can fetch itself.
async function logoDataUri(logoUrl) {
  if (!logoUrl) return null;
  try {
    const res = await fetch(logoUrl);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "image/png";
    const buffer = await res.arrayBuffer();
    return `data:${contentType};base64,${Buffer.from(buffer).toString("base64")}`;
  } catch {
    return null;
  }
}

// Shared social-share card — replaces the old static "YOUR_BUSINESS_NAME" placeholder SVG with
// one rendered from this deployment's real, current business name/tagline/logo. Used as the
// site-wide fallback (app/opengraph-image.js, app/twitter-image.js); any page with its own real
// photo (a blog post, a news item) sets its own openGraph.images instead and never reaches this.
export async function renderOgImage(ImageResponse) {
  const [business, branding] = await Promise.all([getBusinessInfo(), getBranding()]);
  const logo = await logoDataUri(branding.logo_url);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#0f172a",
        }}
      >
        {logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo}
            alt=""
            width={140}
            height={140}
            style={{ borderRadius: "9999px", marginBottom: 36, objectFit: "cover" }}
          />
        )}
        <div
          style={{
            fontSize: 64,
            fontWeight: 800,
            color: "#ffffff",
            textAlign: "center",
            padding: "0 80px",
            lineHeight: 1.15,
          }}
        >
          {business.name}
        </div>
        {business.tagline && (
          <div
            style={{
              fontSize: 32,
              color: "#94a3b8",
              marginTop: 20,
              textAlign: "center",
              padding: "0 100px",
            }}
          >
            {business.tagline}
          </div>
        )}
      </div>
    ),
    { ...OG_IMAGE_SIZE }
  );
}
