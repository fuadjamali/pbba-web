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
  // Same derived-initials wordmark as SiteHeader.js — kept in sync with a business-name edit.
  const initials = (business.name || "")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .join("");
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="glass-surface sticky top-0 z-10 border-b border-border">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <a href="/" className="flex items-center gap-4">
            <span className="flex h-24 w-24 items-center justify-center rounded-full bg-transparent">
              <Logo className="h-[70px] w-[70px] text-primary" />
            </span>
            <span>
              <span className="block text-[96px] leading-none font-extrabold tracking-tight">
                {initials.split("").map((letter, i) => (
                  <span key={i} className={i % 2 === 0 ? "text-primary" : "text-accent"}>
                    {letter}
                  </span>
                ))}
              </span>
              <span className="mt-1 block text-[11px] font-semibold tracking-wide text-foreground uppercase">
                {business.name}
              </span>
            </span>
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
