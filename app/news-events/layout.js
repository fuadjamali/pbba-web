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
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:flex-nowrap sm:gap-6 sm:px-6 sm:py-4">
          <a href="/" className="flex w-full min-w-0 shrink items-center gap-2 sm:w-auto sm:gap-3 lg:gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-transparent sm:h-16 sm:w-16 lg:h-24 lg:w-24">
              <Logo className="h-7 w-7 text-primary sm:h-11 sm:w-11 lg:h-[70px] lg:w-[70px]" />
            </span>
            <span className="min-w-0">
              <span className="block text-3xl leading-none font-extrabold tracking-tight whitespace-nowrap sm:text-5xl lg:text-[96px]">
                {initials.split("").map((letter, i) => (
                  <span key={i} className={i % 2 === 0 ? "text-primary" : "text-accent"}>
                    {letter}
                  </span>
                ))}
              </span>
              <span className="mt-0.5 block text-[8px] leading-tight font-semibold tracking-wide text-foreground uppercase sm:mt-1 sm:text-[10px] lg:text-[11px]">
                {business.name}
              </span>
            </span>
          </a>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium">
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
