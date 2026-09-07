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

// history's body is likewise free-form, but this deployment's own content (and the natural
// shape of a "history" section generally) is intro paragraph(s), then a short label like
// "Milestones That Shaped Us", then a run of "<date-ish prefix>: <what happened>" paragraphs,
// then an optional closing paragraph. The date prefix is deliberately loose — "August 5, 2024",
// "End of Feb-2026", "Early 2025" all qualify — since it just needs to end in a year and read
// as a date at a glance; the only real constraint is a plain-language admin isn't forced into
// one exact date format. When at least two dated paragraphs are found, render them as an actual
// timeline instead of plain text with dates buried in it; otherwise fall through to the
// plain-paragraph treatment, same as splitMissionVision above.
function parseTimeline(body) {
  const blocks = body
    .split(/(?:\r?\n\s*){2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  const dateLineRe = /^([A-Za-z][A-Za-z0-9,.\-\s]{2,40}\d{4}):\s*([\s\S]+)$/;

  const i0 = blocks.findIndex((b) => dateLineRe.test(b));
  if (i0 === -1) return null;
  let i1 = i0;
  while (i1 + 1 < blocks.length && dateLineRe.test(blocks[i1 + 1])) i1++;

  const events = blocks.slice(i0, i1 + 1).map((b) => {
    const m = b.match(dateLineRe);
    return { date: m[1], text: m[2].trim() };
  });
  if (events.length < 2) return null;

  const hasLabel = i0 > 0 && blocks[i0 - 1].length < 60 && !dateLineRe.test(blocks[i0 - 1]);
  const label = hasLabel ? blocks[i0 - 1] : null;
  const intro = blocks.slice(0, hasLabel ? i0 - 1 : i0).join("\n\n") || null;
  const outro = blocks.slice(i1 + 1).join("\n\n") || null;

  return { label, intro, events, outro };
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

// A vertical timeline for history's dated milestones, shared across all three layouts the same
// way MissionVisionCards is. `onImage` follows the same translucent-white-on-photo treatment as
// MissionVisionCards, for the same reason.
function Timeline({ timeline, onImage }) {
  const textClass = onImage ? "text-white/90" : "text-muted";
  const labelClass = onImage ? "text-white/70" : "text-muted";
  const dateClass = onImage ? "text-white" : "text-primary";
  const cardClass = onImage
    ? "rounded-xl border border-white/30 bg-white/10 p-4 backdrop-blur-sm"
    : "glass-surface rounded-xl p-4";
  const eventTextClass = onImage ? "text-white/85" : "text-muted";
  return (
    <div className="mx-auto max-w-2xl text-left">
      {timeline.intro && <p className={`whitespace-pre-line ${textClass}`}>{timeline.intro}</p>}
      {timeline.label && (
        <h3 className={`mt-10 text-center text-sm font-bold tracking-widest uppercase ${labelClass}`}>
          {timeline.label}
        </h3>
      )}
      <ol className="relative mt-6 border-l-2 border-accent/60 pl-7">
        {timeline.events.map((ev, i) => (
          <li key={i} className={i === timeline.events.length - 1 ? "relative" : "relative pb-8"}>
            <span className="btn-glossy absolute top-1 -left-[31px] h-4 w-4 rounded-full ring-4 ring-background/40" />
            <p className={`text-sm font-bold ${dateClass}`}>{ev.date}</p>
            <div className={`mt-1.5 ${cardClass}`}>
              <p className={`text-sm ${eventTextClass}`}>{ev.text}</p>
            </div>
          </li>
        ))}
      </ol>
      {timeline.outro && <p className={`mt-8 whitespace-pre-line ${textClass}`}>{timeline.outro}</p>}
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
// the heading grew — object-contain avoids that regardless of section height. The image itself
// also renders at reduced opacity here (on top of the admin's own overlay-strength scrim) since
// a full-strength photo behind a long block of text — timeline or not — reads as noise, not a
// backdrop.
// `sectionStyle` is a passthrough for app/page.js's Home Page Layout `order` value (see that
// file's sectionOrder comment) — applied to whichever root <section> below actually renders,
// same as every other reorderable section on the page. `maxW` is the same file's Fill-toggle
// width class (see its sectionMaxW comment) — only used by the image+text grid layout below;
// the text-only layouts (no image, and the "behind" full-bleed one) keep their own narrower
// max-w-4xl regardless of Fill, since a solid paragraph of body text reading edge-to-edge on a
// wide monitor is a readability regression, not a win, unlike a two-column image+text layout.
export default function ImageTextSection({ id, data, sectionStyle, maxW = "max-w-6xl" }) {
  const missionVision = splitMissionVision(data.body);
  const timeline = missionVision ? null : parseTimeline(data.body);
  const wide = missionVision || timeline;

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
            className="h-full w-full object-contain object-bottom opacity-45 sm:object-cover sm:object-center"
          />
          <div className={`absolute inset-0 ${overlayClass}`} />
        </div>
        <div className={`relative mx-auto px-6 py-20 text-center ${wide ? "max-w-5xl" : "max-w-4xl"}`}>
          <h2 className={`text-3xl font-bold ${textStyle.heading}`}>{data.heading}</h2>
          {missionVision ? (
            <div className="mt-10">
              <MissionVisionCards missionVision={missionVision} onImage />
            </div>
          ) : timeline ? (
            <div className="mt-10">
              <Timeline timeline={timeline} onImage />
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
            ) : timeline ? (
              <div className="mt-6">
                <Timeline timeline={timeline} />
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

  if (timeline) {
    return (
      <section id={id} className="mx-auto max-w-5xl px-6 py-20 text-center" style={sectionStyle}>
        <h2 className="text-3xl font-bold">{data.heading}</h2>
        <div className="mt-10">
          <Timeline timeline={timeline} />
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
