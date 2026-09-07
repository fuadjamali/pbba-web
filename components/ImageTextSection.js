import { IconTargetArrow, IconTelescope } from "@tabler/icons-react";
import { OVERLAY_OPACITY_CLASSES, TEXT_STYLE_CLASSES } from "@/lib/overlaySettings";

// vision-mission's body is free-form admin text, but by far the most common shape (including
// this deployment's own seeded content) is "Our Mission\n\n<paragraph>\n\nOur Vision\n\n
// <paragraph>". When it matches, render Mission/Vision as two distinct cards instead of one gray
// wall of text — much livelier, and it's the one section shape common enough to be worth a
// special case. Anything else (a single free-form paragraph, or a body that doesn't mention both)
// falls through to the same plain-paragraph treatment every other ImageTextSection user gets.
function splitMissionVision(body) {
  const match = body.match(/^\s*our mission\s*([\s\S]*?)\s*our vision\s*([\s\S]*)$/i);
  if (!match) return null;
  const [, mission, vision] = match;
  if (!mission.trim() || !vision.trim()) return null;
  return { mission: mission.trim(), vision: vision.trim() };
}

// The two Mission/Vision cards, shared by all three layouts below (text-only, image left/right,
// image "behind") so a client can freely switch image position without the Mission/Vision
// treatment itself changing. `onImage` swaps in a translucent white surface + solid dark text —
// glass-surface's own tint is theme-background-based, which reads muddy against the "behind"
// layout's own photo + color scrim underneath it.
function MissionVisionCards({ missionVision, stacked, onImage }) {
  const cardClass = onImage
    ? "rounded-2xl border border-white/40 bg-white/90 p-6 text-left shadow-lg backdrop-blur-sm"
    : "glass-surface shine rounded-2xl p-6 text-left";
  const headingClass = onImage ? "mt-4 text-lg font-bold text-primary" : "text-gradient-brand mt-4 text-lg font-bold";
  const bodyClass = onImage ? "mt-2 whitespace-pre-line text-sm text-gray-700" : "mt-2 whitespace-pre-line text-sm text-muted";
  return (
    <div className={`grid gap-5 ${stacked ? "" : "sm:grid-cols-2"}`}>
      <div className={cardClass}>
        <span className="btn-glossy inline-flex h-11 w-11 items-center justify-center rounded-full text-primary-foreground">
          <IconTargetArrow size={22} />
        </span>
        <h3 className={headingClass}>Our Mission</h3>
        <p className={bodyClass}>{missionVision.mission}</p>
      </div>
      <div className={cardClass}>
        <span className="btn-glossy inline-flex h-11 w-11 items-center justify-center rounded-full text-primary-foreground">
          <IconTelescope size={22} />
        </span>
        <h3 className={headingClass}>Our Vision</h3>
        <p className={bodyClass}>{missionVision.vision}</p>
      </div>
    </div>
  );
}

// Shared home-page renderer for a singleton "image + heading + body" section — used by the
// about, vision-mission, and history blocks in app/page.js, which render identically off their
// own Postgres row (lib/aboutInfo.js, lib/visionMissionInfo.js, lib/historyInfo.js). Three real
// call sites, not a speculative abstraction — see components/ImageTextSectionForm.js for the
// admin-side counterpart these rows are edited through.
//
// Three layouts depending on data.image_position: no image is the original centered
// text-only treatment; "left"/"right" is an in-flow image+text grid (image always first/on top
// below md:, so there's no collision risk to design around regardless of body length); "behind"
// reuses the hero section's exact full-bleed-background pattern — object-contain/object-bottom
// below sm:, object-cover/center from sm: up, plus the overlay/text-style scrim — since it
// carries the identical risk hero's own single-image fallback was built to avoid (a long body
// pushing text into an image cropped by an arbitrary uploaded aspect ratio). A first version of
// the hero mobile image used object-cover for this and it visibly overlapped real content once
// the heading grew — object-contain avoids that regardless of section height.
// `sectionStyle` is a passthrough for app/page.js's Home Page Layout `order` value (see that
// file's sectionOrder comment) — applied to whichever root <section> below actually renders,
// same as every other reorderable section on the page. `maxW` is the same file's Fill-toggle
// width class (see its sectionMaxW comment) — only used by the image+text grid layout below;
// the text-only layouts (no image, and the "behind" full-bleed one) keep their own narrower
// max-w-4xl regardless of Fill, since a solid paragraph of body text reading edge-to-edge on a
// wide monitor is a readability regression, not a win, unlike a two-column image+text layout.
export default function ImageTextSection({ id, data, sectionStyle, maxW = "max-w-6xl" }) {
  const missionVision = splitMissionVision(data.body);

  if (data.image && data.image_position === "behind") {
    const overlayClass = OVERLAY_OPACITY_CLASSES[data.overlay_strength] || OVERLAY_OPACITY_CLASSES.medium;
    const textStyle = TEXT_STYLE_CLASSES[data.text_style] || TEXT_STYLE_CLASSES.auto;
    return (
      <section id={id} className="relative isolate overflow-hidden" style={sectionStyle}>
        <div className="absolute inset-0 bg-gradient-to-br from-[#c7dcff] to-[#93b8f5]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={data.image}
            alt=""
            className="h-full w-full object-contain object-bottom sm:object-cover sm:object-center"
          />
          <div className={`absolute inset-0 ${overlayClass}`} />
        </div>
        <div className={`relative mx-auto px-6 py-20 text-center ${missionVision ? "max-w-5xl" : "max-w-4xl"}`}>
          <h2 className={`text-3xl font-bold ${textStyle.heading}`}>{data.heading}</h2>
          {missionVision ? (
            <div className="mt-10">
              <MissionVisionCards missionVision={missionVision} onImage />
            </div>
          ) : (
            <p className={`mt-4 whitespace-pre-line ${textStyle.subheading}`}>{data.body}</p>
          )}
        </div>
      </section>
    );
  }

  if (data.image) {
    return (
      <section id={id} className={`mx-auto ${maxW} px-6 py-20`} style={sectionStyle}>
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div className={data.image_position === "right" ? "md:order-2" : ""}>
            <div className="relative">
              <div className="absolute -inset-3 -z-10 rounded-[2rem] bg-gradient-to-br from-primary/30 to-accent/30 blur-xl" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={data.image} alt="" className="glass-surface w-full rounded-2xl object-cover p-1.5" />
            </div>
          </div>
          <div className={data.image_position === "right" ? "md:order-1" : ""}>
            <h2 className="text-3xl font-bold">{data.heading}</h2>
            {missionVision ? (
              <div className="mt-6">
                <MissionVisionCards missionVision={missionVision} stacked />
              </div>
            ) : (
              <p className="mt-4 whitespace-pre-line text-muted">{data.body}</p>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (missionVision) {
    return (
      <section id={id} className="mx-auto max-w-5xl px-6 py-20 text-center" style={sectionStyle}>
        <h2 className="text-3xl font-bold">{data.heading}</h2>
        <div className="mt-10">
          <MissionVisionCards missionVision={missionVision} />
        </div>
      </section>
    );
  }

  return (
    <section id={id} className="mx-auto max-w-4xl px-6 py-20 text-center" style={sectionStyle}>
      <h2 className="text-3xl font-bold">{data.heading}</h2>
      <p className="mt-4 whitespace-pre-line text-muted">{data.body}</p>
    </section>
  );
}
