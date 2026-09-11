import { Archivo, Public_Sans, IBM_Plex_Mono } from "next/font/google";
import SessionProviderWrapper from "@/components/SessionProviderWrapper";
import ThemeScript from "@/components/ThemeScript";
import { CartProvider } from "@/components/CartContext";
import { BusinessNameProvider } from "@/components/BusinessNameContext";
import { LogoProvider } from "@/components/LogoContext";
import { getBusinessInfo } from "@/lib/businessInfo";
import { getBranding } from "@/lib/branding";
import { getRootAlert } from "@/lib/rootAlert";
import { getSiteUrl } from "@/lib/siteUrl";
import "./globals.css";

// Headline face — a crisp, high-clarity grotesk with no decorative curves, so headings read
// instantly at any size. Public Sans (built for the US government's own web standards,
// chosen specifically for legibility) carries body copy. IBM Plex Mono is reserved for
// figures/labels — stat numbers, admin data — where a tabular, "data" feel is wanted.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["500"],
});

// Dynamic (not a static `metadata` export) so the browser tab title / SEO title / favicon
// reflect admin-editable values (lib/businessInfo.js, lib/branding.js) instead of hardcoded
// ones. `icons` is only set when a custom favicon/apple-icon has actually been uploaded at
// /admin/logo — omitting the key otherwise lets Next.js's file-convention app/icon.svg keep
// applying exactly as before, rather than this having to duplicate that fallback itself.
export async function generateMetadata() {
  const [business, branding] = await Promise.all([getBusinessInfo(), getBranding()]);
  const icons = {};
  if (branding.favicon_url) icons.icon = branding.favicon_url;
  if (branding.apple_icon_url) icons.apple = branding.apple_icon_url;

  return {
    metadataBase: new URL(getSiteUrl(business)),
    title: {
      default: business.name,
      template: `%s — ${business.name}`,
    },
    description: business.description,
    // TODO: this is still a trial/beta build (see the banner) running on a *.vercel.app address
    // while the client's real domain already serves a different, live site — indexing it now
    // would create duplicate-content conflicts with that site. Remove this once the client is
    // ready to launch this build for real (i.e. once its domain actually points here).
    robots: { index: false, follow: true },
    ...(Object.keys(icons).length > 0 && { icons }),
  };
}

export default async function RootLayout({ children }) {
  const [business, branding, rootAlert] = await Promise.all([
    getBusinessInfo(),
    getBranding(),
    getRootAlert(),
  ]);

  return (
    <html
      lang="en"
      className={`${archivo.variable} ${publicSans.variable} ${plexMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full flex flex-col">
        {rootAlert.enabled && rootAlert.message && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-400">
            {rootAlert.message}
          </div>
        )}
        <BusinessNameProvider name={business.name}>
          <LogoProvider logoUrl={branding.logo_url}>
            <SessionProviderWrapper>
              <CartProvider>{children}</CartProvider>
            </SessionProviderWrapper>
          </LogoProvider>
        </BusinessNameProvider>
      </body>
    </html>
  );
}
