import Link from "next/link";
import Logo from "@/components/Logo";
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
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-0.5 gap-y-2 px-0.5 py-3 sm:gap-x-6 sm:px-6 sm:py-4 lg:flex-nowrap lg:px-4">
          <Link href="/" className="flex shrink-0 items-center gap-2 sm:gap-3 lg:gap-4">
            <span className="flex h-[101px] w-[101px] shrink-0 items-center justify-center rounded-full bg-transparent lg:h-[133px] lg:w-[133px]">
              <Logo className="h-[65px] w-[65px] text-primary lg:h-[96px] lg:w-[96px]" />
            </span>
            <span className="shrink-0">
              <span className="block text-[50px] leading-none font-extrabold tracking-tight whitespace-nowrap lg:text-[100px]">
                {initials.split("").map((letter, i) => (
                  <span key={i} className={i % 2 === 0 ? "text-primary" : "text-accent"}>
                    {letter}
                  </span>
                ))}
              </span>
              <span className="mt-1 block whitespace-nowrap text-[8px] leading-tight font-semibold tracking-wide text-foreground uppercase lg:text-[12px]">
                {business.name}
              </span>
            </span>
          </Link>
          <div className="flex flex-nowrap items-center gap-x-4 gap-y-2 text-sm font-medium">
            <Link href="/" className="hover:text-muted">
              Home
            </Link>
            <Link href="/news-events" className="hover:text-muted">
              News &amp; Events
            </Link>
          </div>
        </nav>
      </header>

      <main className={`mx-auto ${mainMaxW} px-6 py-16`}>{children}</main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted">
        <Link href="/" className="hover:text-foreground">
          &larr; Back to home
        </Link>
        <p className="mt-4">
          © {new Date().getFullYear()} {business.name}. All rights reserved.
        </p>
        <p className="mt-2 text-xs">
          Designed and developed by{" "}
          <a
            href="https://www.linkedin.com/in/fuad-jamali-181b3694/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
          >
            Fuad Jamali
          </a>
        </p>
      </footer>
    </div>
  );
}
