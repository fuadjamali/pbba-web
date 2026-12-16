"use client";

import { useSyncExternalStore } from "react";

// Subscribes to a CSS media query. The server render and the first client render report
// `false` (no reduced-motion preference), then the browser's real value takes over.
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}
