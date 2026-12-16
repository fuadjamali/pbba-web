"use client";

import { useEffect } from "react";

// Fades elements marked data-reveal up into view as they are scrolled to, a few cards at a time,
// and fades their photos in once loaded. components/ThemeScript.js adds the "reveal-ready" class
// before the first paint (not for visitors who reduce motion, and not in the admin area); without
// it nothing is hidden. Marking "reveal-on" tells the CSS this script is running, so the
// stylesheet's fallback (show everything after a few seconds) only applies if it never starts.
export default function RevealOnScroll() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("reveal-ready")) return undefined;
    root.classList.add("reveal-on");

    const pending = new Set();
    const show = (el) => {
      el.classList.add("is-visible");
      pending.delete(el);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          show(entry.target);
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    // Backup for browsers that don't report intersections reliably (for example a page opened in
    // the background): anything that has reached the screen, or been scrolled past, is shown.
    const check = () => {
      for (const el of pending) {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) {
          show(el);
          observer.unobserve(el);
        }
      }
    };
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    const timers = [300, 1200, 2500].map((delay) => setTimeout(check, delay));

    // Tracked per run of this effect (React may start it twice), not with marks on the elements.
    const seen = new WeakSet();
    const fadeIn = (img) => {
      if (img.complete || seen.has(img)) return;
      seen.add(img);
      img.classList.add("img-fade");
      const done = () => img.classList.remove("img-fade");
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    };

    const watch = (el) => {
      if (seen.has(el) || el.classList.contains("is-visible")) return;
      seen.add(el);
      // Cards side by side come in one after another.
      const siblings = [...(el.parentElement?.children || [])].filter((c) => c.hasAttribute("data-reveal"));
      const index = siblings.indexOf(el);
      if (index > 0) el.style.setProperty("--reveal-delay", `${Math.min(index, 5) * 80}ms`);
      pending.add(el);
      observer.observe(el);
      el.querySelectorAll("img").forEach(fadeIn);
    };

    const scan = (node) => {
      if (!(node instanceof Element)) return;
      if (node.hasAttribute("data-reveal")) watch(node);
      node.querySelectorAll("[data-reveal]").forEach(watch);
    };
    scan(document.body);

    // Content added after the page loads (for example more portfolio pictures) is watched too.
    const mutations = new MutationObserver((records) => {
      for (const record of records) record.addedNodes.forEach(scan);
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
      timers.forEach(clearTimeout);
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  return null;
}
