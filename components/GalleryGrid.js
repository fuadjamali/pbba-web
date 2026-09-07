"use client";

import { useEffect, useRef, useState } from "react";
import { IconX, IconZoomIn, IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { ASPECT_RATIOS } from "@/lib/photoAspectRatios";

const MAX_ZOOM = 3;

function distance(touches) {
  const [a, b] = touches;
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}

// Public /gallery grid — and the home page's "3 most recent photos" preview — with a
// click-to-zoom lightbox (scroll/pinch to zoom, drag to pan). Same interaction model as
// components/ProductGallery.js, but browsing the whole `photos` array with prev/next arrows
// instead of a fixed thumbnail strip under one product.
//
// `layout="masonry"` (default, used by /gallery) renders a Pinterest-style collage via CSS
// multi-column flow: portrait and landscape photos each keep their own real aspect ratio and
// pack tightly one after another down each column, rather than being forced into equal-height
// grid rows (where a landscape photo next to a portrait one leaves a gap under it). `layout=
// "grid"` (used by the home page's fixed 3-up preview) keeps the plain equal-column grid, with
// `gridClassName` letting that caller pick its own column count.
export default function GalleryGrid({
  photos,
  layout = "masonry",
  gridClassName = "mt-10 grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3",
}) {
  const [index, setIndex] = useState(null);
  const [zoom, setZoom] = useState({ scale: 1, x: 0, y: 0 });
  const dragState = useRef(null);
  const pinchState = useRef(null);
  const overlayRef = useRef(null);

  const lightboxOpen = index !== null;
  const current = lightboxOpen ? photos[index] : null;

  // Focus the overlay once when it opens so Escape/Arrow keys work immediately without the
  // visitor needing to click into it first.
  useEffect(() => {
    if (lightboxOpen) overlayRef.current?.focus();
  }, [lightboxOpen]);

  function openLightbox(i) {
    setIndex(i);
    setZoom({ scale: 1, x: 0, y: 0 });
  }

  function closeLightbox() {
    setIndex(null);
    setZoom({ scale: 1, x: 0, y: 0 });
  }

  function go(delta) {
    setIndex((prev) => (prev + delta + photos.length) % photos.length);
    setZoom({ scale: 1, x: 0, y: 0 });
  }

  function clampZoom(next) {
    const scale = Math.min(MAX_ZOOM, Math.max(1, next.scale));
    return scale === 1 ? { scale: 1, x: 0, y: 0 } : { ...next, scale };
  }

  function handleWheel(e) {
    e.preventDefault();
    setZoom((prev) => clampZoom({ ...prev, scale: prev.scale - e.deltaY * 0.0015 }));
  }

  function handleDoubleClick() {
    setZoom((prev) => (prev.scale > 1 ? { scale: 1, x: 0, y: 0 } : { scale: 2.2, x: 0, y: 0 }));
  }

  function handleMouseDown(e) {
    if (zoom.scale === 1) return;
    dragState.current = { startX: e.clientX, startY: e.clientY, origin: zoom };
  }

  function handleMouseMove(e) {
    if (!dragState.current) return;
    const { startX, startY, origin } = dragState.current;
    setZoom(
      clampZoom({
        scale: origin.scale,
        x: origin.x + (e.clientX - startX),
        y: origin.y + (e.clientY - startY),
      })
    );
  }

  function handleMouseUp() {
    dragState.current = null;
  }

  function handleTouchStart(e) {
    if (e.touches.length === 2) {
      pinchState.current = { startDist: distance(e.touches), origin: zoom };
    } else if (e.touches.length === 1 && zoom.scale > 1) {
      dragState.current = {
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        origin: zoom,
      };
    }
  }

  function handleTouchMove(e) {
    if (e.touches.length === 2 && pinchState.current) {
      e.preventDefault();
      const { startDist, origin } = pinchState.current;
      const ratio = distance(e.touches) / startDist;
      setZoom(clampZoom({ ...origin, scale: origin.scale * ratio }));
    } else if (e.touches.length === 1 && dragState.current) {
      e.preventDefault();
      const { startX, startY, origin } = dragState.current;
      setZoom(
        clampZoom({
          scale: origin.scale,
          x: origin.x + (e.touches[0].clientX - startX),
          y: origin.y + (e.touches[0].clientY - startY),
        })
      );
    }
  }

  function handleTouchEnd(e) {
    if (e.touches.length < 2) pinchState.current = null;
    if (e.touches.length < 1) dragState.current = null;
  }

  function handleKeyDown(e) {
    if (e.key === "Escape") closeLightbox();
    else if (e.key === "ArrowLeft" && photos.length > 1) go(-1);
    else if (e.key === "ArrowRight" && photos.length > 1) go(1);
  }

  const isMasonry = layout === "masonry";
  const containerClassName = isMasonry
    ? "mt-10 columns-1 gap-6 sm:columns-2 lg:columns-3"
    : gridClassName;
  const figureClassName = isMasonry
    ? "mb-6 block w-full break-inside-avoid overflow-hidden rounded-xl glass-surface shine shadow-sm"
    : "overflow-hidden rounded-xl glass-surface shine shadow-sm";

  return (
    <>
      <div className={containerClassName}>
        {photos.map((photo, i) => (
          <figure key={photo.id} className={figureClassName}>
            <button
              type="button"
              onClick={() => openLightbox(i)}
              style={{ aspectRatio: (ASPECT_RATIOS[photo.aspect_ratio] || ASPECT_RATIOS["1:1"]).cssRatio }}
              className="group relative block w-full overflow-hidden bg-gray-100 dark:bg-gray-800"
            >
              {/* Admin-editable image source — plain <img>, same reasoning as products/blog. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.image}
                alt={photo.caption || ""}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
              <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white opacity-0 transition group-hover:opacity-100">
                <IconZoomIn size={14} /> Zoom
              </span>
            </button>
            {photo.caption && (
              <figcaption className="p-3 text-sm text-muted">{photo.caption}</figcaption>
            )}
          </figure>
        ))}
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
          onKeyDown={handleKeyDown}
          tabIndex={-1}
          ref={overlayRef}
        >
          <button
            type="button"
            onClick={closeLightbox}
            aria-label="Close"
            className="absolute right-4 top-4 z-20 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <IconX size={20} />
          </button>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous photo"
                className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 sm:left-4"
              >
                <IconChevronLeft size={24} />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next photo"
                className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 sm:right-4"
              >
                <IconChevronRight size={24} />
              </button>
              <p className="absolute top-4 left-1/2 z-20 -translate-x-1/2 text-xs font-medium text-white/70">
                {index + 1} / {photos.length}
              </p>
            </>
          )}

          <div
            className="h-full w-full overflow-hidden"
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onDoubleClick={handleDoubleClick}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.image}
              alt={current.caption || ""}
              draggable={false}
              className="h-full w-full select-none object-contain"
              style={{
                transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`,
                cursor: zoom.scale > 1 ? "grab" : "zoom-in",
                transition: dragState.current || pinchState.current ? "none" : "transform 0.15s ease-out",
              }}
            />
          </div>

          {current.caption && (
            <p className="absolute bottom-4 left-1/2 z-20 max-w-[80%] -translate-x-1/2 text-center text-sm text-white/80">
              {current.caption}
            </p>
          )}

          <p className="absolute bottom-4 right-4 hidden text-xs text-white/60 sm:block">
            Scroll or pinch to zoom · double-click to reset
          </p>
        </div>
      )}
    </>
  );
}
