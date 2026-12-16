"use client";

import { useEffect, useRef, useState } from "react";

// Counts a figure such as "20+" up from 0 the first time it scrolls into view. The finished value
// is what the server renders, so it is correct without scripts. Years and other numbers from
// 1000 up are shown as they are, and so is everything for visitors who reduce motion.
export default function CountUp({ value, duration = 1200 }) {
  const match = String(value).match(/^(\D*)(\d+)(\D*)$/);
  const target = match ? Number(match[2]) : null;
  const animate = target !== null && target > 0 && target < 1000;
  const [shown, setShown] = useState(String(value));
  const ref = useRef(null);

  useEffect(() => {
    if (!animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    if (!("IntersectionObserver" in window)) return undefined;
    let frame;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setShown(`${match[1]}${Math.round(target * eased)}${match[3]}`);
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
    // The figure only animates once, when the component first mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <span ref={ref} aria-label={String(value)}>
      <span aria-hidden="true">{shown}</span>
    </span>
  );
}
