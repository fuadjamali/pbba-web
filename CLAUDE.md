# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"pbba-web" — a multi-tenant website template for small-business clients (products/portfolio,
booking, cart/checkout, membership, blog, etc.), tier-gated by a `PLAN` env var. Each client gets
their own Vercel deployment of this same codebase; features are switched on/off per deployment via
`PLAN` (basic/plus/premium) and, within that ceiling, per-module by the client's own admin panel.

Do not re-derive this from scratch — `docs/developer-notes.md` (env vars, plan-tier mechanics,
deploy checklist, gotchas already hit) and `docs/modules-blueprint.md` (full feature inventory) are
authoritative and kept up to date. Read both before making non-trivial changes; update them when you
add/remove/change a module.

## Commands

```bash
docker-compose up -d          # local Postgres (port 5460 — see docker-compose.yml)
npm install
cp .env.local.example .env.local   # then fill in NEXTAUTH_SECRET etc.
npm run seed                  # creates admins table + one bcrypt admin (admin@example.com / changeme123 by default)
npm run dev                   # http://localhost:3210
npm run build
npm run start
npm run lint                  # eslint (flat config, eslint-config-next/core-web-vitals)
npm run db:pull-prod          # refresh local DB from production on demand
npm run smoke-test            # BASE_URL=... TEST_PLAN=basic|plus|premium npm run smoke-test — route-health + plan-gating check, no auth, no CRUD coverage
npm run generate-identity
```

There is no test framework/runner in this repo — `smoke-test.js` is a plain Node script hitting a
running deployment over HTTP, not a unit/integration test suite. There's no "run a single test"
command because there are no unit tests.

## Architecture

**Route protection is centralized in `proxy.js`** (this Next.js version's renamed `middleware.js` —
see `AGENTS.md`/`node_modules/next/dist/docs/` for what else changed from the Next.js you know).
It holds explicit allowlists (`PUBLIC_ROUTES`/`PUBLIC_PREFIXES`, `PROTECTED_ROUTES`/
`PROTECTED_PREFIXES`) — anything not matched, 401s with "Site Unavailable", even if a `page.js`
exists for it. Adding a new admin route requires adding it here, separately from wiring it into the
plan system below; both are easy to forget and each fails differently (missing from `proxy.js` →
401 regardless of module state; missing from `lib/plan.js` → reachable regardless of tier).

**Every admin Server Action must call `await requireAdmin()` (`lib/requireAdmin.js`) before anything
else.** A Server Action can be requested directly, so `proxy.js` guarding the page address is not
enough. The `"/admin/:path*"` matcher entry in `proxy.js` is also required: without it, addresses
ending like image files (`/admin/products/x.png`) skip the proxy. `npm run smoke-test` checks both.

An admin action that changes data shown on more than one public page must call
`revalidatePath("/", "layout")`, because public pages are cached.

**Two independent gates stack on every request**: `proxy.js`'s allowlist (route exists at all /
requires admin auth) and `lib/plan.js`'s module system (route belongs to a module this deployment's
tier — and the client's own Feature Config — actually includes). A module outside the plan 401s
regardless of auth state. `lib/plan.js` is the single source of truth for tier logic
(`isModuleInTier`, `getModuleStates`, `isAdminPathEnabled`, `isPublicPathEnabled`,
`isNavItemEnabled`) — read its comments before touching gating, especially the prefix-matching
footguns already documented there (`/admin/member-resets` vs `/admin/members`, anchor-only nav
items needing `ANCHOR_MODULES`).

**Two fully separate auth systems**, not one with roles: admins (NextAuth JWT, `admins` table,
`NEXTAUTH_SECRET`) and members (custom HMAC-signed cookie, `members` table, `MEMBER_AUTH_SECRET`).
Admin routes are gated centrally in `proxy.js`; member routes pass `proxy.js` unchallenged and are
self-protecting via `app/member/(protected)/layout.js`'s own session check. See "Two separate auth
systems" in `docs/developer-notes.md` before touching either.

**No migrations directory.** Every `lib/<feature>.js` module owns its own schema via
`ensureTable()`, run lazily on first use: `CREATE TABLE IF NOT EXISTS` + `ALTER TABLE ADD COLUMN IF
NOT EXISTS` for anything added later. `db/schema.sql` reflects the original seed shape only, not the
live schema. `CREATE TABLE IF NOT EXISTS` is **not** atomic in Postgres — concurrent first-time
callers can race; new tables must swallow the specific duplicate-object error or use an advisory
lock for multi-row seeds. Full pattern and rationale in `docs/developer-notes.md`'s "Table-creation
races" section — follow it for any new table.

**Content module shape**, repeated ~20 times (Products, Blog, Gallery, News & Events, Reviews,
Partners, Team, Certifications, Portfolio, Stats, How It Works, Orders, ...): `lib/<feature>.js`
(schema + CRUD + seed-if-empty) → `app/admin/(protected)/<feature>/{page,new,[id],[id]/edit,
actions}.js` (List/Create/Detail/Edit/Delete) → `components/<Feature>Form.js` (shared create/edit
form) → rendering in `app/page.js` or a dedicated `app/<feature>/` tree. Follow this shape for a new
content module rather than inventing a new one; see "Where things live" in `docs/developer-notes.md`.

**Config split**: `config/site.js` holds the few things that are still code-level per-deployment
config (business identity wiring, the one static `plans` marketing key — nulled on real client
sites). Nearly everything a visitor or admin sees is Postgres-backed and admin-editable instead (nav,
section headings, root alert banner, site-unavailable/cookie-consent text, admin panel's own text
and nav) — don't add a new hardcoded string to a component if an existing `lib/<thing>.js` +
admin-editable pattern already covers that kind of content.

**Session-derived, never client-trusted, fields**: `member_account_id` on orders/bookings/reviews,
discount amounts, and anything else that could be spoofed are always recomputed/derived server-side
from the authenticated session or DB state at the moment of the write — never taken from form/client
input. Follow this pattern for anything new in checkout/booking/reviews.

**Images**: `components/ImageFileInput.js` + `lib/blob.js` → Vercel Blob for the common single-file
case (client validates type + Vercel's 4.5MB Server Action body cap); `components/ImageCropModal.js`
adds a shared crop/rotate/straighten step in front of it for the 12 forms that use it. Product photo
galleries (up to 8 photos) bypass the Server Action cap entirely via direct-to-Blob browser upload
through `app/api/upload-product-photo/route.js` — see `docs/developer-notes.md` for the cover-photo
race this needs guarding against (`lib/productPhotos.js` keeps delete/add/set-cover as single
transactions).

## Key gotchas already hit (see `docs/developer-notes.md` for full detail on each)

- Compute "today" from local date parts, never `new Date().toISOString().slice(0,10)` (UTC
  conversion reads as yesterday in the evening west of UTC) — bit both `lib/bookings.js` and
  `components/BookingFlow.js` once.
- Server Components can't modify cookies — a session-invalidation check in a layout must
  `redirect()`, not call something that clears a cookie.
- Never nest a `<form>` — anything meant to be embedded inside another form (e.g.
  `AIAssistantButton`) must call its server action directly with a manually-built `FormData`, not
  `useActionState` + a real `<form>` element.
- `object-cover` on a mobile full-bleed section with a portrait image zooms content under the
  buttons — use `object-contain object-bottom` below `sm:` for any new full-bleed image section.
