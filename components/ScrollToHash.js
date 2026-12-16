"use client";

import { useEffect } from "react";

// Arriving from another page on a link such as "/#about", the browser's own jump to the section
// can be lost while the page is still loading, leaving the visitor at the top. This repeats it
// once the page is ready, and again after pictures load unless the visitor has started scrolling.
export default function ScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    let userMoved = false;
    const stop = () => {
      userMoved = true;
    };
    const jump = () => {
      if (!userMoved) document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    };
    const events = ["wheel", "touchstart", "keydown", "pointerdown"];
    events.forEach((name) => window.addEventListener(name, stop, { passive: true, once: true }));
    // Repeated while the page settles: sections above can still change height after the first.
    const timers = [100, 600, 1500, 2500].map((delay) => setTimeout(jump, delay));
    if (document.readyState !== "complete") window.addEventListener("load", jump, { once: true });
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("load", jump);
      events.forEach((name) => window.removeEventListener(name, stop));
    };
  }, []);

  return null;
}
