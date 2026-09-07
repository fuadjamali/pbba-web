"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import GalleryGrid from "@/components/GalleryGrid";

const PAGE_SIZE = 24;

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function pillClassName(active) {
  return `rounded-full border px-3 py-1.5 text-sm font-medium transition ${
    active
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border text-foreground hover:bg-surface-alt"
  }`;
}

const selectClassName =
  "rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground focus:border-accent focus:outline-none";

function buildFilterQuery({ tag, year, month }) {
  let query = "";
  if (tag) query += `&tag=${encodeURIComponent(tag)}`;
  if (year) query += `&year=${year}`;
  if (month) query += `&month=${month}`;
  return query;
}

// Tag pills + a Year/Month timeline filter, on top of the masonry GalleryGrid, plus infinite
// scroll — the point of all three is the same problem: a gallery with hundreds of photos
// shouldn't load, decode, and render every one of them just to show the first screenful, and
// hundreds of undated-looking thumbnails are hard to browse without SOME way to narrow them
// down. `initialPhotos`/`initialHasMore` are page 1 (unfiltered), fetched server-side by
// app/gallery/page.js; everything after that (a filter change, scrolling further down)
// re-fetches from /api/gallery-photos client-side. `timeline` is every (year, month) that
// actually has a photo (lib/gallery.js's getPhotoTimeline), so the Year/Month dropdowns only
// ever offer choices with real photos behind them.
export default function GalleryBrowser({ initialPhotos, initialHasMore, tagCounts, timeline }) {
  const [activeTag, setActiveTag] = useState(null);
  const [activeYear, setActiveYear] = useState(null);
  const [activeMonth, setActiveMonth] = useState(null);
  const [photos, setPhotos] = useState(initialPhotos);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const sentinelRef = useRef(null);
  // Guards against an older, slower in-flight fetch (e.g. from a filter someone already changed
  // away from) overwriting the results of a newer one that resolved first.
  const requestIdRef = useRef(0);

  const years = useMemo(() => [...new Set(timeline.map((t) => t.year))], [timeline]);
  const monthsForActiveYear = useMemo(
    () => (activeYear ? timeline.filter((t) => t.year === activeYear) : []),
    [timeline, activeYear]
  );

  const isFirstRun = useRef(true);
  useEffect(() => {
    // The very first render already has the right data via initialPhotos/initialHasMore — only
    // re-fetch when a filter actually changes after that.
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    const requestId = ++requestIdRef.current;
    setLoading(true);
    const query = buildFilterQuery({ tag: activeTag, year: activeYear, month: activeMonth });
    fetch(`/api/gallery-photos?limit=${PAGE_SIZE}${query}`)
      .then((r) => r.json())
      .then((data) => {
        if (requestIdRef.current !== requestId) return;
        setPhotos(data.photos);
        setHasMore(data.hasMore);
      })
      .finally(() => {
        if (requestIdRef.current === requestId) setLoading(false);
      });
  }, [activeTag, activeYear, activeMonth]);

  const loadMore = useCallback(() => {
    if (loading || !hasMore) return;
    const requestId = ++requestIdRef.current;
    setLoading(true);
    const query = buildFilterQuery({ tag: activeTag, year: activeYear, month: activeMonth });
    fetch(`/api/gallery-photos?limit=${PAGE_SIZE}&offset=${photos.length}${query}`)
      .then((r) => r.json())
      .then((data) => {
        if (requestIdRef.current !== requestId) return;
        setPhotos((prev) => [...prev, ...data.photos]);
        setHasMore(data.hasMore);
      })
      .finally(() => {
        if (requestIdRef.current === requestId) setLoading(false);
      });
  }, [loading, hasMore, activeTag, activeYear, activeMonth, photos.length]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore();
      },
      { rootMargin: "800px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore]);

  function selectYear(value) {
    setActiveYear(value);
    setActiveMonth(null);
  }

  const filterKey = `${activeTag || ""}-${activeYear || ""}-${activeMonth || ""}`;
  const hasActiveFilter = activeTag || activeYear || activeMonth;

  return (
    <>
      {(tagCounts.length > 0 || years.length > 0) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {years.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                value={activeYear ?? ""}
                onChange={(e) => selectYear(e.target.value ? Number(e.target.value) : null)}
                className={selectClassName}
                aria-label="Filter by year"
              >
                <option value="">Any year</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              {activeYear && (
                <select
                  value={activeMonth ?? ""}
                  onChange={(e) => setActiveMonth(e.target.value ? Number(e.target.value) : null)}
                  className={selectClassName}
                  aria-label="Filter by month"
                >
                  <option value="">Any month</option>
                  {monthsForActiveYear.map((m) => (
                    <option key={m.month} value={m.month}>
                      {MONTH_NAMES[m.month - 1]} ({m.count})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {tagCounts.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTag(null)}
                className={pillClassName(activeTag === null)}
              >
                All
              </button>
              {tagCounts.map((t) => (
                <button
                  key={t.tag}
                  type="button"
                  onClick={() => setActiveTag(t.tag)}
                  className={pillClassName(activeTag === t.tag)}
                >
                  {t.tag} <span className="opacity-60">({t.count})</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {photos.length === 0 && !loading ? (
        <p className="mt-10 text-center text-muted">
          {hasActiveFilter ? "No photos match these filters." : "No photos yet."}
        </p>
      ) : (
        // Keyed by the combined filter so switching filters starts the masonry layout (and the
        // lightbox's internal photo index) fresh instead of carrying over state from the
        // previous list.
        <GalleryGrid key={filterKey} photos={photos} layout="masonry" />
      )}

      <div ref={sentinelRef} aria-hidden="true" className="h-1" />
      {loading && <p className="mt-6 text-center text-sm text-muted">Loading more…</p>}
    </>
  );
}
