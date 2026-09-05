import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import ColorThemeSwitcher from "@/components/ColorThemeSwitcher";
import { getBusinessInfo } from "@/lib/businessInfo";
import { getHomeLayout } from "@/lib/homeLayout";

export default async function NewsEventsLayout({ children }) {
  const [business, homeLayout] = await Promise.all([getBusinessInfo(), getHomeLayout()]);
  // Mirrors app/page.js's sectionMaxW: Home Page Layout's "Fill browser width" toggle is a
  // site-wide content-width setting, not home-page-only, so this page's <main> respects it too.
  // The header <nav> stays at max-w-6xl regardless, same as the home page's own header.
  const mainMaxW = homeLayout.contentWidth === "fill" ? "max-w-none" : "max-w-4xl";
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <a href="/" className="flex items-center gap-2 text-xl font-bold">
            <Logo className="h-7 w-7" />
            {business.name}
          </a>
          <div className="flex items-center gap-6 text-sm font-medium">
            <a href="/" className="hover:text-muted">
              Home
            </a>
            <a href="/news-events" className="hover:text-muted">
              News &amp; Events
            </a>
            <ColorThemeSwitcher />
            <ThemeToggle />
          </div>
        </nav>
      </header>

      <main className={`mx-auto ${mainMaxW} px-6 py-16`}>{children}</main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted">
        <a href="/" className="hover:text-foreground">
          &larr; Back to home
        </a>
        <p className="mt-4">
          © {new Date().getFullYear()} {business.name}. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
