"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { TEXT_STYLE_CLASSES } from "@/lib/overlaySettings";

const AUTOPLAY_MS = 7000;

// How dark the shade over the photo is, per the slide's overlay strength.
const SCRIM_CLASSES = {
  light: "bg-gradient-to-b from-[#0f1520]/50 via-[#0f1520]/10 to-[#0f1520]/80",
  medium: "bg-gradient-to-b from-[#0f1520]/55 via-[#0f1520]/25 to-[#0f1520]/90",
  dark: "bg-gradient-to-b from-[#0f1520]/70 via-[#0f1520]/45 to-[#0f1520]/95",
};

// Renders one slide's background — same image markup/reasoning app/page.js's hero section has
// always used (see the long object-contain/object-bottom comment this was lifted from), plus a
// video variant. `active` drives the Ken Burns pan/zoom (CSS class further down) and, for video,
// imperative play()/pause() so only the on-screen slide's video actually decodes/plays.
function SlideMedia({ slide, active, reducedMotion, fit }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (active) {
      video.currentTime = 0;
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [active]);

  const kenBurnsClass = active && !reducedMotion ? "hero-slide-kenburns" : "";
  const focalStyle = { objectPosition: `center ${slide.focal_position ?? 50}%` };

  if (slide.media_type === "video" && slide.background_video) {
    return (
      <video
        ref={videoRef}
        src={slide.background_video}
        muted
        loop
        playsInline
        preload="auto"
        style={focalStyle}
        className={`h-full w-full object-cover ${kenBurnsClass}`}
      />
    );
  }

  if (!slide.background_image) return null;

  // Split banner: two photos side by side from `sm:` up, joined by a thin red line. Phones show
  // the first photo only (its upright crop when there is one).
  if (slide.secondary_image) {
    return (
      <div className="absolute inset-0 grid sm:grid-cols-2">
        <picture>
          {slide.background_image_mobile && (
            <source media="(max-width: 639px)" srcSet={slide.background_image_mobile} />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.background_image} alt="" style={focalStyle} className={`h-full w-full object-cover ${kenBurnsClass}`} />
        </picture>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={slide.secondary_image} alt="" style={focalStyle} className={`hidden h-full w-full object-cover sm:block ${kenBurnsClass}`} />
        <div aria-hidden="true" className="absolute inset-y-0 left-1/2 hidden w-0.5 -translate-x-1/2 bg-gradient-to-b from-transparent via-primary to-transparent sm:block" />
      </div>
    );
  }

  // With no fixed banner height the banner fills the screen. Phones and upright screens show the
  // whole picture; wider screens fill the frame, which trims the sides a little.
  if (fit) {
    return (
      <>
        {/* A blurred copy fills whatever the whole picture leaves empty. */}
        <img
          src={slide.background_image}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl"
        />
        <picture>
        {slide.background_image_mobile && (
          <source media="(max-width: 639px)" srcSet={slide.background_image_mobile} />
        )}
        <img
          src={slide.background_image}
          alt=""
          style={{ "--hero-focal": `center ${slide.focal_position ?? 50}%` }}
          className={`relative h-full w-full sm:landscape:object-cover sm:landscape:[object-position:var(--hero-focal)] ${
            // A phone picture is made to fill the screen; a wide one is shown whole instead.
            slide.background_image_mobile ? "object-cover max-sm:object-center sm:object-contain sm:object-bottom" : "object-contain object-bottom"
          }`}
        />
        </picture>
      </>
    );
  }


  if (slide.background_image_mobile) {
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={slide.background_image_mobile}
          alt=""
          style={focalStyle}
          className={`h-full w-full object-cover sm:hidden ${kenBurnsClass}`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={slide.background_image}
          alt=""
          style={focalStyle}
          className={`hidden h-full w-full object-cover sm:block ${kenBurnsClass}`}
        />
      </>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={slide.background_image}
      alt=""
      // Below `sm:` the picture stays anchored to the bottom; the focus applies from `sm:` up.
      style={{ "--hero-focal": `center ${slide.focal_position ?? 50}%` }}
      className={`h-full w-full object-contain object-bottom sm:object-cover sm:[object-position:var(--hero-focal)] ${kenBurnsClass}`}
    />
  );
}

// The hero banner — one slide behaves exactly like the old single hero always did (no chrome at
// all, zero visual change); two or more play as an autoplaying carousel. `slides` is already
// filtered to active-only, in display order (lib/heroSlides.getActiveHeroSlides). `sectionMaxW`
// is the Home Page Layout Fill-width class, same as every other section on the page.
export default function HeroCarousel({ slides, sectionMaxW, heightPx }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const hidden = useSyncExternalStore(
    (onChange) => {
      document.addEventListener("visibilitychange", onChange);
      return () => document.removeEventListener("visibilitychange", onChange);
    },
    () => document.hidden,
    () => false
  );
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const touchStartX = useRef(null);
  const multi = slides.length > 1;

  useEffect(() => {
    if (!multi || paused || hidden || reducedMotion) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [multi, paused, hidden, reducedMotion, slides.length]);

  function goTo(next) {
    setIndex(((next % slides.length) + slides.length) % slides.length);
  }

  function handleTouchStart(e) {
    touchStartX.current = e.touches[0].clientX;
  }
  function handleTouchEnd(e) {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 50) return;
    goTo(delta < 0 ? index + 1 : index - 1);
  }
  function handleKeyDown(e) {
    if (!multi) return;
    if (e.key === "ArrowLeft") goTo(index - 1);
    if (e.key === "ArrowRight") goTo(index + 1);
  }

  const slide = slides[index];
  // "auto" (the default, and the only option most admins ever pick) now renders like "light" —
  // white text — since the scrim below guarantees enough contrast for it on any photo. Left as
  // its own TEXT_STYLES entry so an admin can still explicitly force "dark" for a deliberately
  // light/pastel photo where white text would wash out.
  const heroStyle =
    slide.text_style === "dark" ? TEXT_STYLE_CLASSES.dark : TEXT_STYLE_CLASSES.light;
  const textAnimClass = reducedMotion ? "" : "hero-slide-text-enter";

  return (
    <section
      className="relative isolate flex min-h-svh flex-col justify-end overflow-hidden bg-footer"
      style={{ order: -1, ...(heightPx ? { height: heightPx, minHeight: heightPx } : {}) }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
    >
      <style>{`
        @keyframes hero-kenburns { from { transform: scale(1); } to { transform: scale(1.08); } }
        .hero-slide-kenburns { animation: hero-kenburns ${AUTOPLAY_MS + 1500}ms ease-out forwards; }
        @keyframes hero-text-enter { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .hero-slide-text-enter > * { animation: hero-text-enter 600ms ease-out both; }
        .hero-slide-text-enter > *:nth-child(2) { animation-delay: 90ms; }
        .hero-slide-text-enter > *:nth-child(3) { animation-delay: 180ms; }
        @keyframes hero-progress-fill { from { width: 0%; } to { width: 100%; } }
        .hero-progress-fill { animation: hero-progress-fill ${AUTOPLAY_MS}ms linear forwards; }
      `}</style>

      {/* Every active slide's media is kept mounted (not just the current one), crossfaded via
          opacity — the extra load is small for a handful of hero slides, and it means the next
          slide's asset never has to fetch on-transition (an eager, simpler stand-in for manual
          preloading). Video playback is still gated to the active slide only, see SlideMedia. */}
      {slides.map((s, i) => (
        <div
          key={s.id}
          aria-hidden={i !== index}
          className={`absolute inset-0 bg-[#0f1520] transition-opacity duration-700 ${
            i === index ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <SlideMedia slide={s} active={i === index} reducedMotion={reducedMotion} fit={!heightPx} />
          {/* A navy shade, darkest at the bottom where the text sits, so white text reads on any
              photo. The slide's overlay strength picks how dark it is. Fixed colours on purpose:
              this darkens a photo, it is not a themed surface. */}
          <div aria-hidden="true" className={`absolute inset-0 ${SCRIM_CLASSES[s.overlay_strength] || SCRIM_CLASSES.medium}`} />
        </div>
      ))}

      <div key={index} className={`relative mx-auto w-full ${sectionMaxW} px-5 pt-36 pb-20 sm:px-8 sm:pb-24`}>
        {(slide.image_caption || slide.secondary_caption) && (
          <div className="mb-7 flex justify-between gap-4 text-xs font-semibold tracking-[0.14em] text-white/85 uppercase sm:text-[13px]">
            <span>{slide.image_caption}</span>
            <span className="hidden sm:inline">{slide.secondary_image ? slide.secondary_caption : ""}</span>
          </div>
        )}
        <div className={textAnimClass}>
          {slide.badge_text && (
            <p className="mb-5 inline-flex rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
              {slide.badge_text}
            </p>
          )}
          <h1
            className={`max-w-5xl text-[clamp(2.75rem,8vw,7rem)] leading-[0.95] font-extrabold ${heroStyle.heading}`}
          >
            {/* A "×" in the heading (as in "Portsmouth × Bangladesh") is picked out in a light red. */}
            {slide.heading.split(/(×)/).map((part, i) =>
              part === "×" ? (
                <span key={i} className="text-[#ff7a7f]">×</span>
              ) : (
                part
              )
            )}
          </h1>
          {slide.subheading && (
            <p className={`mt-6 max-w-2xl text-lg leading-relaxed sm:text-xl ${heroStyle.subheading}`}>{slide.subheading}</p>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            {slide.primary_cta_label && (
              <a
                href={slide.primary_cta_href || "#"}
                className="rounded-full bg-primary px-7 py-4 text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                {slide.primary_cta_label}
              </a>
            )}
            {slide.secondary_cta_label && (
              <a
                href={slide.secondary_cta_href || "#"}
                className={`rounded-full border px-7 py-4 text-[15px] font-semibold backdrop-blur-sm ${heroStyle.secondaryBtn}`}
              >
                {slide.secondary_cta_label}
              </a>
            )}
          </div>
        </div>
      </div>

      {multi && (
        <>

          {/* Segmented progress indicator — each bar fills over the autoplay interval (paused,
              via CSS animation-play-state, whenever hover/visibility/reduced-motion has paused
              autoplay itself), and doubles as click-to-jump navigation. */}
          <div className="absolute right-5 bottom-6 z-10 flex items-center gap-2 sm:right-8">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label="Previous slide"
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-white/10 text-white backdrop-blur transition hover:bg-white/20 sm:flex"
            >
              <IconChevronLeft size={18} />
            </button>
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index}
                className="h-1.5 w-8 overflow-hidden rounded-full bg-white/30"
              >
                <span
                  className="block h-full rounded-full bg-white"
                  style={{
                    width: i < index ? "100%" : i > index ? "0%" : undefined,
                    // Longhand animation-* properties only, never mixed with the `animation`
                    // shorthand on the same element — React warns (and can silently drop a
                    // later update) when a shorthand and one of its own longhands are both set
                    // across rerenders, which this span's props do every tick (index/paused
                    // change on every autoplay tick and every hover).
                    animationName:
                      i === index && !paused && !hidden && !reducedMotion ? "hero-progress-fill" : undefined,
                    animationDuration: `${AUTOPLAY_MS}ms`,
                    animationTimingFunction: "linear",
                    animationFillMode: "forwards",
                    animationPlayState: paused ? "paused" : "running",
                  }}
                />
              </button>
            ))}
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-label="Next slide"
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-white/10 text-white backdrop-blur transition hover:bg-white/20 sm:flex"
            >
              <IconChevronRight size={18} />
            </button>
          </div>
        </>
      )}

      {/* Announces the change for screen reader / assistive-tech users, who don't get the
          visual crossfade as a signal that content moved. */}
      <div aria-live="polite" className="sr-only">
        {multi ? `Slide ${index + 1} of ${slides.length}: ${slide.heading}` : ""}
      </div>
    </section>
  );
}
