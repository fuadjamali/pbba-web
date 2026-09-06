"use client";

import { useState } from "react";
import { IconChevronDown, IconMenu2, IconUserCircle } from "@tabler/icons-react";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import ColorThemeSwitcher from "@/components/ColorThemeSwitcher";
import CartIcon from "@/components/CartIcon";
import SiteNavDropdown from "@/components/SiteNavDropdown";

export default function SiteHeader({
  nav,
  businessName,
  cartEnabled = true,
  membersEnabled = true,
  themesEnabled = true,
  footerEnabled = true,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileGroupOpen, setMobileGroupOpen] = useState(null);
  const navItems = nav || [];
  // Derived, not hardcoded, so a business-name edit at /admin/business keeps this in sync —
  // e.g. "Student Welfare Association Portsmouth" -> "SWAP", alternating brand colors.
  const initials = (businessName || "")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .join("");

  return (
    <header className="glass-surface sticky top-0 z-10 border-b border-border">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:gap-x-6 sm:px-6 sm:py-4">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="flex shrink-0 cursor-pointer items-center gap-2 text-left sm:gap-3 lg:gap-4"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-transparent sm:h-20 sm:w-20 lg:h-32 lg:w-32">
            <Logo className="h-8 w-8 text-primary sm:h-14 sm:w-14 lg:h-[92px] lg:w-[92px]" />
          </span>
          <span className="shrink-0">
            <span className="block text-4xl leading-none font-extrabold tracking-tight whitespace-nowrap sm:text-6xl lg:text-[128px]">
              {initials.split("").map((letter, i) => (
                <span key={i} className={i % 2 === 0 ? "text-primary" : "text-accent"}>
                  {letter}
                </span>
              ))}
            </span>
            <span className="mt-0.5 block text-[9px] leading-tight font-semibold tracking-wide text-foreground uppercase sm:mt-1 sm:text-[11px] lg:text-[13px]">
              {businessName}
            </span>
          </span>
        </button>

        <div className="hidden items-center gap-8 text-base font-medium lg:flex">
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
              <a key={item.href} href={item.href} className="whitespace-nowrap hover:text-accent">
                {item.label}
              </a>
            )
          )}
        </div>

        <div className="flex items-center gap-3">
          {cartEnabled && <CartIcon />}
          {themesEnabled && <ColorThemeSwitcher className="hidden sm:inline-block" />}
          <ThemeToggle className="hidden sm:inline-block" />
          {membersEnabled && (
            <a
              href="/member/login"
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-border px-5 py-2.5 text-sm font-medium text-foreground hover:bg-surface-alt lg:inline-flex"
            >
              <IconUserCircle size={16} />
              Member Login
            </a>
          )}
          {footerEnabled && (
            <a
              href="#contact"
              className="btn-glossy shine hidden whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-medium text-primary-foreground lg:inline-block"
            >
              Get in touch
            </a>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle menu"
            className="rounded-lg border border-border p-2 lg:hidden"
          >
            <IconMenu2 size={18} />
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="border-t border-border lg:hidden">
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

            <div className="mt-2 flex items-center gap-2 sm:hidden">
              {themesEnabled && <ColorThemeSwitcher />}
              <ThemeToggle />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
