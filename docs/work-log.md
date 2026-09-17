# Work Log

Reconstructed from the full commit history (`git log`, 114 commits, 2026-08-11 to present) —
**not a real timer**. Methodology: commits on the same date within 60 minutes of each other are
grouped into one working session; each session gets a 20-minute buffer before its first commit
and 10 minutes after its last (time spent before the first save and wrapping up after the last);
a lone commit gets a 30-minute floor. Gaps over 60 minutes start a new session.

**This systematically undercounts any session that produced one large commit** — a squashed
scaffold, a big feature landed in a single commit, or heavy in-editor work between saves leaves
no timestamp trail for the clustering to see. Days flagged ⚠️ below contain at least one commit
that almost certainly represents more real work than its cluster's estimate shows. Treat every
number here as a floor, not a precise record — useful for a rough sense of where the time went,
not for billing to the hour.

## 2026-09-17 (~32m)

- **07:26 – 07:58** — Extracted two more write-ups into the technical reference-doc series started
  the session before: a dedicated, deeper doc for Team & People (the most relationally complex
  admin section in the codebase — three tables, two independent "former" flags that combine with
  OR, a hand-built type-to-search combobox with no dropdown library, a URL-persisted admin list
  filter), plus a fourth doc covering the WhatsApp group-chat-link feature's shared-resolver
  pattern. Also trimmed the earlier extended-sections doc's own Team write-up down to a pointer at
  the new dedicated one, so the detailed content only lives in one place instead of two that could
  drift out of sync.

## 2026-09-15 (~1h 05m) ⚠️

- **15:54 – 16:24** (~30m) — Confirmed the client's real domain (swaport.org.uk) now actually
  serves this build rather than a separate, older site still running there, and removed the
  `noindex` directive added the session before as a precaution against exactly that conflict —
  search engines can index the site for real now. Updated the production `NEXTAUTH_URL` env var to
  match the real domain.
- **23:08 – 23:43** (~35m) ⚠️ — Added support for a WhatsApp group-chat invite link as an
  alternative to the existing one-to-one number, behind one shared resolver function
  (`getWhatsappHref()`) reused by all three "Chat on WhatsApp" buttons on the site so they can't
  drift out of sync. Then wrote and published the first set of technical reference documents,
  extracting the Hero/Partners/About/Gallery admin-panel-and-public-render internals (schema,
  behavior, rendering logic, every library involved) into a form meant for porting to another
  site. The reference-doc work represents substantially more research/writing time than this
  cluster's two commits show — most of it happened as Artifact publishes, which leave no commit
  trail until extracted into the repo, as they were here.

## 2026-09-11 (~32m) ⚠️

- **10:46 – 11:18** — A full SEO metadata overhaul: replaced a broken static placeholder
  social-share image (still literally reading "YOUR_BUSINESS_NAME") with one dynamically rendered
  from the real business name/tagline/logo via `next/og`, added OpenGraph/Twitter/canonical
  metadata to every page that was missing it, and gated the sitemap by which modules are actually
  enabled for this deployment. Along the way, found that production's `NEXTAUTH_URL` pointed at a
  login-gated internal domain instead of the real public one — silently breaking both the
  social-share image and NextAuth's own callback URLs. Fixed by splitting "canonical identity"
  (the client's real eventual domain) from "where this build is actually reachable right now" into
  two separate helpers, since the two weren't the same address yet. ⚠️ involved real investigation
  time (comparing production log output, testing through Vercel's deployment-protection bypass on
  preview deploys) a two-commit day understates.

## 2026-09-10 (~1h 00m)

- **19:05 – 19:35** — Increased the hero section's mobile-only minimum height by ~10% (measured
  the actual rendered height, then set an explicit floor via a mobile-scoped Tailwind class
  alongside the existing desktop one). Added an optional, admin-orderable "Action link" field to
  Partners — reused the same internal/external destination picker Hero's CTA buttons already use,
  and made each partner card's element type itself switch between `<a>` and `<div>` depending on
  whether a link is set, rather than always rendering a link and disabling it. Reverted the
  desktop partners layout back to a 3-column grid on a same-session follow-up request, while
  keeping the newly-added mobile 1-column layout unchanged.

## 2026-09-09 (~1h 04m)

- **19:59 – 20:33** — Added a `display_order` field to Partners (admin form + DB column,
  following the same pattern already used for Team Members) and switched the home page's
  "Trusted by" strip from a multi-column alphabetical grid to one partner per row, ordered by
  that field instead of name. Then took a second run at the gallery-section mobile-clipping bug
  reported the day before: the first fix (`overflow-x-hidden` on the section alone) had been
  deployed but the user confirmed on a real iPhone, in both Safari and Chrome-iOS, that the
  subheading was still cut off and the "View full gallery" link still invisible — proving
  `overflow-x-hidden` alone wasn't enough, since it only clips content within an already
  correctly-sized box. Root cause turned out to be a WebKit quirk where a block left at default
  `width: auto` can have that width miscomputed from an `overflow: auto` descendant's oversized
  intrinsic content — here, the gallery slider's `width: max-content` marquee track — instead of
  properly containing it. Fixed by forcing an explicit `w-full min-w-0` on both the gallery
  section and the marquee's own scroll wrapper, confirmed working by the user on their iPhone.

## 2026-09-08 (~1h 44m)

- **21:44 – 22:16** (~32m) — Chased a "gallery slider breaks the page on mobile" report through
  three distinct real bugs before landing on the actual cause. First fix: the slider's photo
  cards were a fixed height from the smallest breakpoint up, so a landscape (16:9) card rendered
  wider than most phone screens — scaled the height down for mobile. Reported still broken;
  second fix: the Sidebar Layout preset's grid wrapper only set `grid-template-columns` at the
  `lg:` breakpoint, relying on implicit auto-placement to stack below that — added an explicit
  `grid-cols-1` mobile-first base, standard practice this codebase already uses everywhere else.
  Still reported broken, and a fresh screenshot (via curl, sidestepping this session's own
  unreliable mobile-viewport emulation) showed the fix didn't even apply — this production site
  isn't using Sidebar Layout at all, so that fix was inert. The real cause, confirmed against a
  real iPhone screenshot: iOS WebKit (Safari, and every other iOS browser, which must use WebKit)
  doesn't reliably honor `overflow-x: hidden` set only on `<html>` — the page could still be
  scrolled/rubber-banded sideways. Fixed by setting it again on `<body>` too (the documented fix
  for this exact WebKit quirk), confirmed by the user on their own iPhone afterward.
- **23:21 – 23:33** (~12m) — Set an explicit desktop minimum height on the hero carousel (was
  purely content-driven via padding, ~410px for typical slide copy), with flex centering so
  shorter slide text doesn't sit pinned to the top of the taller box. Iterated the exact value
  three times on request (620px → 720px → 700px).

## 2026-09-07 (~10h 22m, likely more) ⚠️

- **00:46 – 01:24** — Removed the hero carousel's dimming scrim (`bg-background/N` over every
  slide's image/video), which had been washing photos out with a light-blue haze in the default
  theme; diagnosed and fixed a real video-visibility bug where the hero video only started
  downloading once its slide became active (`preload="none"` until then) — fine when a user
  clicks to it, but when the autoplay carousel switches to it instead, it had no head start and
  could still be buffering (blank/black) for its whole 7-second window on a mobile connection.
  Confirming the fix took real back-and-forth: an initial fix attempt (checking `video.paused`/
  `readyState` after clicking a slide dot) looked fine because that same click gave the browser
  a "user gesture" and time to buffer, masking the actual autoplay-path bug; had to correlate the
  active slide index against the rendered heading and a batched click+screenshot to catch the
  real failure mode before finding the `preload` root cause.

- **12:03 – 14:05** (~2h 02m) — Replaced several plain-text home page sections with styled
  treatments: Vision & Mission split into two glossy cards; History's dated milestones rendered
  as a timeline (needed two follow-up fixes — the parser split on LF but the admin textarea
  actually saves paragraph breaks as CRLF, and its date-prefix regex was too strict for real
  content like "End of Feb-2026") with the background image faded so it stops fighting a longer
  block of text; How It Works given icon badges instead of plain numbers; Partners and About's
  offerings list restyled from bare text/grid into icon cards; Meet Our Team cards given avatar
  fallbacks and role badges. Closed with a bug-fix pass: Section Text edits weren't invalidating
  the cache on Blog/Gallery/News & Events/Team (only home was revalidated), the footer WhatsApp
  button linked to a dead `wa.me/null` when no number was configured, and the Contact/Enquiry
  sections got a visual polish pass.

- **16:29 – 23:11** (~7h 12m) — The day's largest block, three arcs back to back:
  - *People/Team model*: split "team members" into a `people` table (a person) plus membership
    rows (one stint on one team), so the same person can belong to multiple teams without a
    duplicate record; added Former Team/Member flags and a `/team` side nav to browse past
    rosters by team; fixed a real 401 on the new `/admin/people` routes (missed from `proxy.js`/
    `lib/plan.js`'s route allowlists — the exact gotcha this project's own docs warn about) and
    backfilled the "People Directory" admin nav entry into an already-seeded production table;
    added display order, name search, a team-name filter (persisted through create/edit/delete),
    a type-to-search person combobox, and a duplicate-active-membership guard, the last after a
    real "Unexpected error" bug traced to a legacy `NOT NULL` column the new insert no longer
    wrote to.
  - *Gallery overhaul*: crop ratios (settled on 9:16/16:9 after a false start at 5:7/7:5), a
    full-size zoom lightbox brought to both `/gallery` and the home page preview, an
    admin-editable photo date driving latest-first sorting, automatic client-side compression for
    oversized uploads instead of rejecting them outright, the home preview turned into an
    auto-sliding filmstrip (3 → 6 → 10 photos), `/gallery` itself rebuilt as a Pinterest-style
    masonry collage with infinite-scroll pagination, tag filtering, a Year/Month timeline filter,
    and a debounced caption/tag search box — plus a real bug caught mid-build where the
    pagination fetch's "skip the first run" ref guard broke under React Strict Mode's dev-only
    double-invoke, occasionally letting a stale response race ahead of a real filter change.
  - *Mobile fix + visual redesign*: found and fixed the actual cause of a reported "gallery slide
    broke the page on mobile" bug — the cookie-consent banner's `left-6` position with no
    right-edge constraint, not the gallery at all — and added a global `overflow-x: hidden`
    safety net against the same class of bug recurring; then, asked for a more "corporate class"
    look, drafted and iterated a visual-direction mockup (published as an Artifact, revised twice
    on feedback — first to keep the exact logo colors rather than muting them, then to swap in
    clearer fonts) before implementing it site-wide: Archivo/Public Sans/IBM Plex Mono replacing
    Manrope, flat buttons/cards replacing the glossy gradient treatment (centralized in
    `globals.css`, so roughly 15 components picked it up with no per-file edits), a dark
    "credentials" stats band, and — found while implementing the hero fix — a real bug where the
    hero carousel's per-slide contrast overlay had full database/admin support but was never
    actually rendered, leaving every heading sitting unreadable directly on the raw photo.

## 2026-09-06 (~3h 31m, likely more) ⚠️

- **20:08 – 23:39** — Applied the "glossy" visual redesign (glass-surface cards, shine/gradient
  buttons, gradient stat numbers) site-wide across home/blog/gallery/news-events, without
  changing any admin-configured layout; found and fixed a real bug where the site's loaded font
  (Manrope) was being silently overridden by a hardcoded `Arial, Helvetica, sans-serif` in
  `globals.css`, so every page had been rendering in the browser default font the whole time.
  Spent most of this session on an extended, highly iterative header-sizing pass driven by a long
  back-and-forth over exact logo/wordmark/nav proportions on both desktop and mobile — enlarged
  the SWAP wordmark, then reduced it, rebalanced logo vs. wordmark sizing repeatedly, removed the
  color-theme switcher and dark-mode toggle from the nav to reclaim space, and fixed two distinct
  real overflow bugs along the way: a CSS Grid `min-width:auto` bug causing horizontal scroll, and
  a mobile bug where the hamburger menu button was wrapping onto its own line — the second one
  traced back to the organization-name subtitle forcing a wide single-line box regardless of the
  wordmark's own size, not the wordmark itself, which had been masking the real fix for several
  rounds. Every round of this required live resizing/screenshotting at 320/360/375px and desktop
  widths to verify, none of which shows up in the commit count — **real time here was very likely
  well beyond what ~20 commits over 3.5 hours implies**, given how much of it was visual
  iteration and verification rather than code changes.

## 2026-09-05 (~2h 46m, likely much more) ⚠️

- **20:30 – 21:14** (~44m, commits only) — badly floored: this window's two generic commits
  ("some changes done", "update claude.md") are the only git trace of what was actually a full
  site rebrand — renamed the entire codebase and all content from "falcon-web"/"Falcon Web
  Suite" to "swap-web" across 42 files (package.json, Docker, env samples, storage keys, docs,
  mockups, marketing collateral); set up the local dev environment and Docker Postgres; created
  the Vercel project's env vars, linked the repo, and shipped the first production deployment —
  diagnosed and fixed a real bug where `NEXTAUTH_URL`/`NEXTAUTH_SECRET` had been saved empty,
  breaking admin login in production; ran a full local-to-production database migration
  (`pg_dump`/restore) once real client content existed locally (business info, contact details,
  nav, hero slides, team, etc. for "Student Welfare Association Portsmouth"); did an end-to-end
  verification pass across public routes, plan gating, and a live admin edit. None of this shows
  up in git history — it was direct file edits, `vercel` CLI actions, and raw SQL against both
  databases. **Real length here was very likely several hours**, not the ~44 minutes this
  cluster implies.
- **21:55 – 23:57** (~2h 02m) — Removed the Plans marketing section and fixed an
  invisible-logo fallback in the Partners strip; discovered Partners had no home-page anchor or
  nav entry at all and added both, including a nav-seed migration redone once a renamed nav
  group ("Company" → "Organization" in production) broke the first attempt; renamed the
  Partners section-text label for clarity; researched, wrote, illustrated (hand-built SVG art,
  rasterized and uploaded to Vercel Blob), and published four blog posts — Asian/halal groceries
  in Portsmouth, UK CV/cover-letter conventions, domestic abuse support services (fact-checked
  against primary sources after a first draft contained a wrong helpline detail), and Bangladesh
  Welfare Association Portsmouth (including compositing BWA's real logo into its cover image);
  extended the "Fill browser width" toggle from the home page to Blog/Gallery/News & Events, and
  fixed the admin action's cache revalidation to actually cover all four pages; verified the
  toggle live via the real admin panel. Also mostly invisible to git — the four blog posts and
  their images were inserted directly into both databases, not through the admin CRUD forms.

## 2026-09-04 (~2h 48m) ⚠️

- **11:40 – 13:27** (~1h 47m) — Built the Home Page Layout system (Default/Custom/Sidebar
  presets, drag-and-drop section reorder, a Fill-browser-width toggle shared across all three
  layouts); added the Sidebar Layout preset with an adjustable aside position and multi-select
  aside content (News & Events/Blog/Reviews); grouped Home Page Layout, Section Text, and Site
  Navigation under one "Layout" admin menu; made "Products" the generic label everywhere
  (Feature Config, Home Page Layout, Section Text) instead of the old "(Add-ons)" wording;
  overhauled Site Navigation with drag-and-drop reorder, a typo-proof destination picker, and
  live "switched off" status flags on nav items.
- **17:20 – 18:21** (~1h 01m) — Replaced the single hero with a full multi-slide carousel
  (`hero_slides` table; admin list/reorder/new/edit; autoplay, swipe, keyboard nav, Ken Burns
  pan, a segmented progress bar) with optional per-slide background video; caught and fixed two
  real bugs during end-to-end testing (a shared reorder component silently breaking its own
  aria-labels for a different data shape; a migration that could poison its own transaction on a
  brand-new deployment); moved local Postgres to port 5436 to resolve a clash with another
  project's container; pushed 11 commits and deployed to Vercel production for the first time
  this session; added two more production hero slides (a generated News & Events image, a
  generated Blog video) directly against the live database, since Vercel's Secret-type env vars
  aren't retrievable via the CLI; mirrored production's full database down to local for parity,
  which surfaced a Postgres 16 vs. 17 version mismatch; built `npm run db:pull-prod` to make that
  repeatable on demand; fixed a `.gitignore` bug that had silently excluded
  `.env.example`/`.env.local.example` from version control since the project began. **This
  session's commit count badly understates the real time** — most of the second block was
  interactive production verification (deploys, smoke tests, live browser testing, a manual
  database dump/restore) that leaves no commit trail at all, on top of the usual squashed-commit
  undercount.

## 2026-09-03 (~3h 49m)

- **07:07 – 09:14** (~2h 10m) — Hero section mobile fixes (image/heading collision, optional
  mobile-specific hero image, iterated on in-flow vs. behind-text placement); shipped Vision &
  Mission and History as new optional home page modules; added image upload (left/right/behind
  text) to About Us; extracted the shared `ImageTextSection`/`ImageTextSectionForm` components;
  documented the pattern in `developer-notes.md`.
- **16:30 – 17:12** (~1h 12m) — Added the business name to the admin login page; created this
  work log.

## 2026-09-02 (~2h 14m) ⚠️

- **~11:59** — Added multi-photo product galleries (up to 8 photos/product) with crop, rotate,
  and aspect-ratio cropping; direct-to-Blob upload; admin photo manager; public lightbox. Single
  commit, floored at 30 min — the largest single feature in the whole log, real time here is
  very likely several times that.
- **21:04 – 22:19** (~1h 44m) — Rolled the crop/rotate/straighten tool out to all 12 admin image
  forms (previously Products-only); fixed a real production race in product cover-photo
  selection; fixed the product photo lightbox close button; validated crop output against a
  silent-broken-upload edge case; documented the day's work.

## 2026-08-20 (~1h 22m)

- **00:31 – 00:35** — Made the site fully admin-editable: hero, logo, legal pages, social links,
  nav, admin panel text; fixed a table-creation race that had broken the prod build.
- **17:39 – 17:57** — Changed the pricing CTA copy to "Get my free quote"; added the launch
  to-do list and drafted two booking-service icons.

## 2026-08-19 (~30 min)

- **~20:05** — Added self-serve Feature Config, redesigned compare-plans, updated pricing.

## 2026-08-17 (~1h 34m)

- **02:00 – 02:04** — Added the AI content assistant, booking system, and Premium
  commerce/trust features; fixed a production build failure (DB `search_path`).
- **~19:01** — Added self-serve AI Assistant settings (API key + on/off toggle).
- **~21:46** — Rebranded as the Swap Web Suite demo site, with Plans, pricing, and hero
  visuals.

## 2026-08-16 (~31 min)

- **21:29 – 21:30** — Updated the project intake form and added the Swap Web features
  profile; added Vercel Blob image uploads across every admin CRUD feature; fixed home page nav
  anchors landing under the sticky header.

## 2026-08-15 (~2h 39m) ⚠️

- **08:45 – 10:54** — Added Team/Team Members (public "Meet our team" section), Membership
  (admin CRUD + status verification), Partners (CRUD + "Trusted By" strip), News & Events
  (CRUD + public pages); made the admin nav bar responsive and grouped into dropdowns; migrated
  Stats and How It Works off static config to CRUD; added a back-to-top button, the Gallery
  feature, the Team "show on home" toggle + full `/team` page, and a team demo seed script;
  fixed a real hydration error on `/admin/analytics`. 13 commits in ~2 hours — likely close to
  real time, but on the dense side.

## 2026-08-14 (~40 min)

- **19:13 – 19:23** — Closed 10 feature gaps found from a generalized-template comparison;
  added Burgundy and Onyx Gold as the 7th/8th color themes.

## 2026-08-12 (~3h 00m)

- **17:35 – 17:48** — Removed the stale default Next.js favicon and scaffold icons; added
  developer/author credit.
- **18:53 – 20:40** — Added the enquiry submissions inbox + admin dashboard stats, site
  analytics (visit tracking, world map, country filter), the blog section + CRUD, products CRUD,
  cookie consent + SEO basics + a branded error page, the Contact Us info section, 6 selectable
  color themes; fixed header nav (scroll-to-top, spacing, mobile overflow); renamed the project
  from swap-app to swap-web (app + local Docker DB); updated the tutorial doc.

## 2026-08-11 (~2h 34m) ⚠️

- **~10:52** — Added `CLAUDE.md` with the initial swap-app project brief.
- **13:02 – 14:06** — **Full initial Next.js scaffold: auth, admin panel, home page** (single
  commit — this is the single most understated entry in the whole log, a scaffold like this
  realistically took hours, not the ~1h34m this cluster shows); master color theme system;
  client project profile intake form; developer tutorial + C4 Level 3 diagram; real
  product/portfolio photos and Trustpilot/Google review badges.
- **~17:03** — Added `.vercel` to `.gitignore`.

---

## Cumulative

| Date | Estimated | Cumulative |
|---|---:|---:|
| 2026-08-11 | 2h 34m | 2h 34m |
| 2026-08-12 | 3h 00m | 5h 34m |
| 2026-08-14 | 0h 40m | 6h 14m |
| 2026-08-15 | 2h 39m | 8h 53m |
| 2026-08-16 | 0h 31m | 9h 24m |
| 2026-08-17 | 1h 34m | 10h 58m |
| 2026-08-19 | 0h 30m | 11h 28m |
| 2026-08-20 | 1h 22m | 12h 50m |
| 2026-09-02 | 2h 14m | 15h 04m |
| 2026-09-03 | 3h 49m | 18h 53m |
| 2026-09-04 | 2h 48m | 21h 41m |
| 2026-09-05 | 2h 46m | 24h 27m |
| 2026-09-06 | 3h 31m | 27h 58m |
| 2026-09-07 | 10h 22m | 38h 20m |
| 2026-09-08 | 1h 44m | 40h 04m |
| 2026-09-09 | 1h 04m | 41h 08m |
| 2026-09-10 | 1h 00m | 42h 08m |
| 2026-09-11 | 0h 32m | 42h 40m |
| 2026-09-15 | 1h 05m | 43h 45m |
| 2026-09-17 | 0h 32m | **44h 17m** |

**Running total: ~44h 17m** across 20 working days (2026-08-11 → 2026-09-17) — a floor, not a
ceiling, per the caveats above. Add a new dated entry per work session going forward; keep the
newest at the top.
