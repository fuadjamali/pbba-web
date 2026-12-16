// The leadership timeline as a winding path: boxes in rows (2, then 3 per row), each slightly
// off-grid, joined by dashed teal curves. Positions come from a fixed pattern, so any number of
// entries edited at /admin/history still lays out. Phones and tablets get one winding line with
// the boxes zig-zagging left and right. Used by components/ImageTextSection.js.

import { createElement } from "react";
import {
  IconBriefcase,
  IconBuildingBank,
  IconBuildingCommunity,
  IconBuildingFactory2,
  IconBuildingHospital,
  IconCpu,
  IconDeviceTv,
  IconFlask,
  IconPlane,
  IconSchool,
  IconShieldCheck,
  IconShoppingCart,
  IconUsersGroup,
} from "@tabler/icons-react";

// An icon for each sector, picked from the entry's text; anything else gets a briefcase.
const SECTOR_ICONS = [
  [/public sector|government|council/i, IconBuildingCommunity],
  [/public service|social|charity/i, IconUsersGroup],
  [/manufactur|industr/i, IconBuildingFactory2],
  [/scien|research|lab/i, IconFlask],
  [/bank|financ/i, IconBuildingBank],
  [/aero|defence|defense|aviation/i, IconPlane],
  [/media|broadcast|tv/i, IconDeviceTv],
  [/insur/i, IconShieldCheck],
  [/health|nhs|medic/i, IconBuildingHospital],
  [/educat|universit|school/i, IconSchool],
  [/retail|commerce|shop/i, IconShoppingCart],
  [/tech|software|telecom/i, IconCpu],
];

function sectorIcon(text, props) {
  const match = SECTOR_ICONS.find(([pattern]) => pattern.test(text || ""));
  return createElement(match ? match[1] : IconBriefcase, props);
}

// The last four-digit year in a label such as "End of Feb-2026".
function yearOf(label) {
  const years = (label || "").match(/\b(19|20)\d{2}\b/g);
  return years ? Number(years[years.length - 1]) : null;
}

const VIEW_W = 1000;
const BOX_W = 230;
const BOX_H = 84;
const ROW_PITCH = 200;
const TOP = 70; // room for the first row's arch
const GAP = 4; // space between a line's end and its box
// Small fixed nudges, so the boxes look placed by hand but never overlap.
const NUDGE_X = [-20, 15, -10, 25, -15, 10, 20, -25];
const NUDGE_Y = [0, -22, 10, 26, -16, 14, -10, 20];

function layout(count) {
  const boxes = [];
  let row = 0;
  let i = 0;
  while (i < count) {
    const perRow = row === 0 ? 2 : 3;
    const inRow = Math.min(perRow, count - i);
    const slots = perRow === 2 ? [270, 730] : [160, 500, 840];
    for (let s = 0; s < inRow; s++, i++) {
      const cx = slots[s] + NUDGE_X[i % NUDGE_X.length];
      const y = TOP + row * ROW_PITCH + NUDGE_Y[i % NUDGE_Y.length];
      boxes.push({ x: cx - BOX_W / 2, y, row, cx });
    }
    row++;
  }
  return boxes;
}

function connector(a, b, isLast) {
  const aMid = a.y + BOX_H / 2;
  const bMid = b.y + BOX_H / 2;
  if (a.row !== b.row) {
    // Down to the start of the next row, sweeping back across.
    const y1 = a.y + BOX_H + GAP;
    const y2 = b.y - GAP;
    return `M${a.cx} ${y1} C${a.cx} ${y1 + 75} ${b.cx} ${y2 - 75} ${b.cx} ${y2}`;
  }
  if (a.row === 0) {
    // Arch over the top of the first row.
    const y1 = a.y - GAP;
    const y2 = b.y - GAP;
    const peak = Math.min(y1, y2) - 55;
    return `M${a.cx} ${y1} C${a.cx} ${peak} ${b.cx} ${peak} ${b.cx} ${y2}`;
  }
  if (isLast) {
    // Curl underneath into the final box.
    const y1 = a.y + BOX_H + GAP;
    const y2 = b.y + BOX_H + GAP;
    const low = Math.max(y1, y2) + 55;
    return `M${a.cx} ${y1} C${a.cx} ${low} ${b.cx} ${low} ${b.cx} ${y2}`;
  }
  const x1 = a.x + BOX_W + GAP;
  const x2 = b.x - GAP;
  const mx = (x1 + x2) / 2;
  return `M${x1} ${aMid} C${mx} ${aMid} ${mx} ${bMid} ${x2} ${bMid}`;
}

function Card({ milestone }) {
  return (
    <div className="flex h-full items-stretch rounded-xl overflow-hidden border border-border bg-surface text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md">
      <span
        aria-hidden="true"
        className="flex w-12 shrink-0 items-center justify-center bg-primary text-primary-foreground"
      >
        {sectorIcon(milestone.text, { size: 24, stroke: 1.75 })}
      </span>
      <div className="flex min-w-0 flex-col justify-center gap-1.5 px-3 py-2.5">
        <span className="self-start bg-surface-alt px-1.5 py-0.5 font-mono text-[0.6875rem] font-semibold tracking-wide text-accent">
          {milestone.label}
        </span>
        <span className="text-sm font-semibold leading-snug text-foreground">
          {milestone.text}
        </span>
      </div>
    </div>
  );
}

// "Today" at the start of the path and the earliest year at its end.
function PathTag({ children, style }) {
  return (
    <span
      aria-hidden="true"
      className="absolute bg-primary px-2 py-0.5 font-mono text-[0.6875rem] font-semibold uppercase tracking-wide text-primary-foreground"
      style={style}
    >
      {children}
    </span>
  );
}

const LINE = "stroke-primary";

export default function WindingTimeline({ milestones }) {
  const boxes = layout(milestones.length);
  const lastRowBottom = Math.max(...boxes.map((b) => b.y)) + BOX_H;
  const viewH = lastRowBottom + 65; // room for the closing curl
  const pct = (v, total) => `${(v / total) * 100}%`;
  const first = boxes[0];
  const last = boxes[boxes.length - 1];
  // Entries may be listed newest first or oldest first; "Today" goes at the newest end.
  const firstYear = yearOf(milestones[0]?.label);
  const lastYear = yearOf(milestones[milestones.length - 1]?.label);
  const oldestFirst = firstYear !== null && lastYear !== null && firstYear < lastYear;
  const startTag = oldestFirst ? String(firstYear) : "Today";
  const endTag = oldestFirst ? "Today" : lastYear && String(lastYear);
  const flow = oldestFirst ? "timeline-flow timeline-flow-reverse" : "timeline-flow";

  return (
    <>
      {/* Wide screens: rows of boxes on a winding path. */}
      <div
        data-reveal=""
        className="winding-timeline relative mx-auto hidden w-full lg:block"
        style={{ aspectRatio: `${VIEW_W} / ${viewH}` }}
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${VIEW_W} ${viewH}`}
          className="absolute inset-0 h-full w-full overflow-visible"
          fill="none"
        >
          {boxes.slice(1).map((b, i) => (
            <path
              key={i}
              d={connector(boxes[i], b, i === boxes.length - 2)}
              strokeWidth="2.5"
              strokeDasharray="7 7"
              strokeLinecap="round"
              style={{ "--i": i }}
              className={`${LINE} ${flow}`}
            />
          ))}
        </svg>
        <PathTag style={{ left: pct(first.x, VIEW_W), top: pct(first.y - 30, viewH) }}>
          {startTag}
        </PathTag>
        {endTag && milestones.length > 1 && (
          <PathTag
            style={{ left: pct(last.x + BOX_W - 50, VIEW_W), top: pct(last.y - 30, viewH) }}
          >
            {endTag}
          </PathTag>
        )}
        <ol>
          {milestones.map((milestone, i) => (
            <li
              key={`${milestone.label}-${i}`}
              className="absolute"
              style={{
                left: pct(boxes[i].x, VIEW_W),
                top: pct(boxes[i].y, viewH),
                width: pct(BOX_W, VIEW_W),
                height: pct(BOX_H, viewH),
              }}
            >
              <Card milestone={milestone} />
            </li>
          ))}
        </ol>
      </div>

      {/* Phones and tablets: one winding line, boxes alternating left and right. */}
      <ol className="mx-auto max-w-xl lg:hidden">
        {milestones.map((milestone, i) => {
          const left = i % 2 === 0;
          return (
            <li key={`${milestone.label}-${i}`}>
              <div className={`w-3/4 ${left ? "mr-auto" : "ml-auto"}`}>
                <Card milestone={milestone} />
              </div>
              {i < milestones.length - 1 && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 40"
                  preserveAspectRatio="none"
                  className="block h-10 w-full"
                  fill="none"
                >
                  <path
                    d={
                      left
                        ? "M37.5 0 C37.5 22 62.5 18 62.5 40"
                        : "M62.5 0 C62.5 22 37.5 18 37.5 40"
                    }
                    className={`${LINE} ${flow}`}
                    strokeWidth="2.5"
                    strokeDasharray="6 6"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
