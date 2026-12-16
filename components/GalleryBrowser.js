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

function buildFilterQuery({ tag, year, month, search }) {
  let query = "";
  if (tag) query += `&tag=${encodeURIComponent(tag)}`;
  if (year) query += `&year=${year}`;
  if (month) query += `&month=${month}`;
  if (search) query += `&search=${encodeURIComponent(search)}`;
  return query;
}

// How long to wait after the visitor stops typing before searching — short enough to feel
// responsive, long enough that a normal typing speed doesn't fire a request per keystroke.
const SEARCH_DEBOUNCE_MS = 350;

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
  // `searchInput` tracks the box on every keystroke; `activeSearch` only updates after the
  // visitor pauses typing (below) and is what actually drives the fetch, so typing fast doesn't
  // fire a request per character.
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState(null);
  // Results remember which filter they were fetched for. A slow response for a filter the
  // visitor has already left is then never shown as the current one.
  const filterKey = buildFilterQuery({ tag: activeTag, year: activeYear, month: activeMonth, search: activeSearch });
  const unfiltered = filterKey === "";
  const [results, setResults] = useState({ key: "", photos: initialPhotos, hasMore: initialHasMore });
  // Filter key whose request most recently settled (success or failure), so "loading" can be
  // derived instead of set synchronously inside the effect.
  const [settledKey, setSettledKey] = useState("");
  const [appending, setAppending] = useState(false);
  const sentinelRef = useRef(null);
  // Guards against an older, slower in-flight fetch (e.g. from a filter someone already changed
  // away from) overwriting the results of a newer one that resolved first.
  const requestIdRef = useRef(0);

  // With no filter, the server-rendered page 1 (initialPhotos) is the answer, so it is shown
  // directly rather than re-fetched. Returning to "no filter" after a filtered search lands
  // back on that page 1 this way too.
  const shown =
    unfiltered && results.key !== "" ? { key: "", photos: initialPhotos, hasMore: initialHasMore } : results;
  const photos = shown.photos;
  const hasMore = shown.hasMore;
  const loading = appending || (!unfiltered && settledKey !== filterKey);

  useEffect(() => {
    const id = setTimeout(() => {
      setActiveSearch(searchInput.trim() || null);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [searchInput]);

  const years = useMemo(() => [...new Set(timeline.map((t) => t.year))], [timeline]);
  const monthsForActiveYear = useMemo(
    () => (activeYear ? timeline.filter((t) => t.year === activeYear) : []),
    [timeline, activeYear]
  );

  useEffect(() => {
    if (unfiltered) return;
    const requestId = ++requestIdRef.current;
    fetch(`/api/gallery-photos?limit=${PAGE_SIZE}${filterKey}`)
      .then((r) => r.json())
      .then((data) => {
        if (requestIdRef.current !== requestId) return;
        setResults({ key: filterKey, photos: data.photos, hasMore: data.hasMore });
      })
      .finally(() => {
        if (requestIdRef.current !== requestId) return;
        setSettledKey(filterKey);
        setAppending(false);
      });
  }, [unfiltered, filterKey]);

  const loadMore = useCallback(() => {
    if (loading || !hasMore) return;
    const requestId = ++requestIdRef.current;
    setAppending(true);
    fetch(`/api/gallery-photos?limit=${PAGE_SIZE}&offset=${photos.length}${filterKey}`)
      .then((r) => r.json())
      .then((data) => {
        if (requestIdRef.current !== requestId) return;
        setResults({ key: filterKey, photos: [...photos, ...data.photos], hasMore: data.hasMore });
      })
      .finally(() => {
        if (requestIdRef.current === requestId) setAppending(false);
      });
  }, [loading, hasMore, filterKey, photos]);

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

  const hasActiveFilter = activeTag || activeYear || activeMonth || activeSearch;

  return (
    <>
      <div className="mt-6 flex justify-center">
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search captions and tags…"
          aria-label="Search photos"
          className="w-full max-w-sm rounded-full border border-border bg-surface px-4 py-2 text-sm text-foreground placeholder-muted focus:border-accent focus:outline-none"
        />
      </div>

      {(tagCounts.length > 0 || years.length > 0) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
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
