"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import GalleryGrid from "@/components/GalleryGrid";

const PAGE_SIZE = 24;

function pillClassName(active) {
  return `rounded-full border px-3 py-1.5 text-sm font-medium transition ${
    active
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border text-foreground hover:bg-surface-alt"
  }`;
}

// Tag filter pills + infinite scroll on top of the masonry GalleryGrid — the point of both is the
// same problem: a gallery with hundreds of photos shouldn't load, decode, and render every one of
// them just to show the first screenful. `initialPhotos`/`initialHasMore` are page 1 (unfiltered),
// fetched server-side by app/gallery/page.js; everything after that (a tag switch, scrolling
// further down) re-fetches from /api/gallery-photos client-side.
export default function GalleryBrowser({ initialPhotos, initialHasMore, tagCounts }) {
  const [activeTag, setActiveTag] = useState(null);
  const [photos, setPhotos] = useState(initialPhotos);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const sentinelRef = useRef(null);
  // Guards against an older, slower in-flight fetch (e.g. from a tag someone already clicked
  // away from) overwriting the results of a newer one that resolved first.
  const requestIdRef = useRef(0);

  const isFirstRun = useRef(true);
  useEffect(() => {
    // The very first render already has the right data via initialPhotos/initialHasMore — only
    // re-fetch when the tag actually changes after that.
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    const requestId = ++requestIdRef.current;
    setLoading(true);
    const query = activeTag ? `&tag=${encodeURIComponent(activeTag)}` : "";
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
  }, [activeTag]);

  const loadMore = useCallback(() => {
    if (loading || !hasMore) return;
    const requestId = ++requestIdRef.current;
    setLoading(true);
    const query = activeTag ? `&tag=${encodeURIComponent(activeTag)}` : "";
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
  }, [loading, hasMore, activeTag, photos.length]);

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

  return (
    <>
      {tagCounts.length > 0 && (
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setActiveTag(null)} className={pillClassName(activeTag === null)}>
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

      {photos.length === 0 && !loading ? (
        <p className="mt-10 text-center text-muted">
          {activeTag ? `No photos tagged "${activeTag}".` : "No photos yet."}
        </p>
      ) : (
        // Keyed by tag so switching filters starts the masonry layout (and the lightbox's
        // internal photo index) fresh instead of carrying over state from the previous list.
        <GalleryGrid key={activeTag || "__all__"} photos={photos} layout="masonry" />
      )}

      <div ref={sentinelRef} aria-hidden="true" className="h-1" />
      {loading && <p className="mt-6 text-center text-sm text-muted">Loading more…</p>}
    </>
  );
}
