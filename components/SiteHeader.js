"use client";

import { useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { IconChevronDown, IconMenu2, IconUserCircle } from "@tabler/icons-react";
import Logo from "@/components/Logo";
import { useLogoUrl } from "@/components/LogoContext";
import CartIcon from "@/components/CartIcon";
import SiteNavDropdown from "@/components/SiteNavDropdown";
import { isCurrentPage, resolveNavHref } from "@/lib/navLinks";

export default function SiteHeader({
  nav,
  businessName,
  cartEnabled = true,
  membersEnabled = true,
  footerEnabled = true,
  overlay = false,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileGroupOpen, setMobileGroupOpen] = useState(null);
  const pathname = usePathname();
  const router = useRouter();
  // Section links are rewritten to work from the current page; `current` marks the page itself.
  const link = (item) => ({
    ...item,
    href: resolveNavHref(item.href, pathname),
    current: isCurrentPage(item.href, pathname),
  });
  const navItems = (nav || []).map((item) =>
    item.children ? { ...item, children: item.children.map(link) } : link(item)
  );
  const logoUrl = useLogoUrl();
  // Over a full-screen banner the header is see-through until the page is scrolled.
  const scrolled = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("scroll", onChange, { passive: true });
      return () => window.removeEventListener("scroll", onChange);
    },
    () => window.scrollY > 10,
    () => false
  );
  const clear = overlay && !scrolled && !menuOpen;
  // Derived, not hardcoded, so a business-name edit at /admin/business keeps this in sync —
  // e.g. "Student Welfare Association Portsmouth" -> "SWAP", alternating brand colors.
  const initials = (businessName || "")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .join("");

  return (
    <header
      // The negative margin pulls the banner up underneath; it matches the header's height.
      className={`sticky top-0 z-20 border-b transition-colors duration-300 ${
        overlay ? "-mb-[70px] sm:-mb-[78px] lg:-mb-[116px]" : ""
      } ${clear ? "border-transparent text-white" : "glass-surface border-border"}`}
    >
      <nav className="mx-auto flex max-w-7xl flex-nowrap items-center justify-between gap-y-2 px-3 py-3 sm:gap-x-6 sm:px-6 sm:py-4 lg:px-4">
        <button
          type="button"
          onClick={() => {
            if (pathname === "/") window.scrollTo({ top: 0, behavior: "smooth" });
            else router.push("/");
          }}
          aria-label={`${businessName} home`}
          className="flex shrink-0 cursor-pointer items-center gap-0.5 text-left sm:gap-3 lg:gap-4"
        >
          {/* An uploaded logo stands on its own, as it usually spells out the name already.
              Without one, show the built-in mark beside the initials and business name. */}
          {logoUrl ? (
            <Logo
              className={`h-[45px] w-auto rounded-sm lg:h-[83px] ${
                clear ? "bg-white shadow-[0_0_0_8px_white]" : "dark:bg-white dark:shadow-[0_0_0_8px_white]"
              }`}
            />
          ) : (
            <>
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
                  {businessName}
                </span>
              </span>
            </>
          )}
        </button>

        <div className="hidden items-center gap-3 text-sm font-medium xl:flex">
          {navItems.map((item) =>
            item.children ? (
              <SiteNavDropdown key={item.label} label={item.label} items={item.children} />
            ) : item.cta ? (
              <a
                key={item.href}
                href={item.href}
                className="btn-glossy shine whitespace-nowrap rounded-full px-5 py-2 text-primary-foreground"
              >
                {item.label}
              </a>
            ) : item.highlight ? (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-full border border-accent px-5 py-2 text-accent hover:bg-accent hover:text-white"
              >
                {item.label}
              </a>
            ) : (
              <a
                key={item.href}
                href={item.href}
                aria-current={item.current ? "page" : undefined}
                className={`whitespace-nowrap hover:text-accent ${
                  item.current ? "text-accent underline decoration-2 underline-offset-8" : ""
                }`}
              >
                {item.label}
              </a>
            )
          )}
        </div>

        <div className="flex items-center gap-3">
          {cartEnabled && <CartIcon />}
          {membersEnabled && (
            <a
              href="/member/login"
              className={`hidden items-center gap-1.5 whitespace-nowrap rounded-full border px-5 py-2.5 text-sm font-medium hover:bg-surface-alt hover:text-foreground xl:inline-flex ${clear ? "border-white/60" : "border-border text-foreground"}`}
            >
              <IconUserCircle size={16} />
              Member Login
            </a>
          )}
          {footerEnabled && (
            <a
              href="#contact"
              className="btn-glossy shine hidden whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-medium text-primary-foreground xl:inline-block"
            >
              Get in touch
            </a>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle menu"
            className={`rounded-lg border p-2 xl:hidden ${clear ? "border-white/60" : "border-border"}`}
          >
            <IconMenu2 size={18} />
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="border-t border-border xl:hidden">
          <div className="flex flex-col gap-1 px-6 py-4 text-sm font-medium">
            {navItems.map((item) =>
              item.children ? (
                <div key={item.label}>
                  <button
                    type="button"
                    onClick={() =>
                      setMobileGroupOpen((current) => (current === item.label ? null : item.label))
                    }
                    aria-expanded={mobileGroupOpen === item.label}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-surface-alt"
                  >
                    {item.label}
                    <IconChevronDown
                      size={16}
                      className={`transition-transform ${mobileGroupOpen === item.label ? "rotate-180" : ""}`}
                    />
                  </button>
                  {mobileGroupOpen === item.label && (
                    <div className="ml-3 flex flex-col gap-1 border-l border-border pl-3">
                      {item.children.map((child) => (
                        <a
                          key={child.href}
                          href={child.href}
                          onClick={() => setMenuOpen(false)}
                          className="rounded-lg px-3 py-2 text-muted hover:bg-surface-alt hover:text-foreground"
                        >
                          {child.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={
                    item.cta
                      ? "btn-glossy shine mt-2 rounded-lg px-3 py-2 text-center font-semibold text-primary-foreground"
                      : item.highlight
                        ? "rounded-lg border border-accent px-3 py-2 font-semibold text-accent hover:bg-accent hover:text-white"
                        : "rounded-lg px-3 py-2 hover:bg-surface-alt"
                  }
                >
                  {item.label}
                </a>
              )
            )}
            {membersEnabled && (
              <a
                href="/member/login"
                onClick={() => setMenuOpen(false)}
                className="mt-2 flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 font-medium hover:bg-surface-alt"
              >
                <IconUserCircle size={16} />
                Member Login
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
