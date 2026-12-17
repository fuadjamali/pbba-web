// Fast, no-auth smoke test: checks public route availability, that route protection
// (proxy.js) is doing its job, and that plan/tier gating (lib/plan.js) matches what's
// expected for the target deployment. Doesn't exercise CRUD, cart/checkout, or member/admin
// auth flows — those need a real session and are best driven by hand or a browser-automation
// tool. Run with: npm run smoke-test
//
// BASE_URL — point at a deployed environment instead of localhost.
// TEST_PLAN — which tier the target server is expected to be running (basic|plus|premium,
//   default premium). Must match that server's own PLAN env var, or the gated-route checks
//   below will fail for the wrong reason (testing expectations, not the server, being wrong).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE_URL = process.env.BASE_URL || "http://localhost:3210";
const TEST_PLAN = (process.env.TEST_PLAN || "premium").toLowerCase();

// Mirrors lib/plan.js's tier structure — kept as a small, deliberately duplicated copy rather
// than imported, since this script runs as plain Node outside the Next.js build (no "@/" alias
// resolution) and is meant to test a possibly-remote deployment, not reflect this process's
// own env.
const PLUS_MODULES = [
  "blog",
  "newsEvents",
  "gallery",
  "reviews",
  "partners",
  "team",
  "certifications",
  "booking",
  "ai",
];
const PREMIUM_MODULES = [...PLUS_MODULES, "cart", "members"];
const TIER_MODULES = { basic: [], plus: PLUS_MODULES, premium: PREMIUM_MODULES };

function moduleEnabled(moduleName) {
  return (TIER_MODULES[TEST_PLAN] ?? TIER_MODULES.premium).includes(moduleName);
}

// path -> module it belongs to. Routes not listed here are always reachable regardless of tier
// (home, enquiry, contact, admin login/dashboard/account/contact/enquiries/analytics). Products,
// Portfolio, Stats, How It Works, and About are also tier-unrestricted (present on every plan,
// including Basic — see CORE_MODULES in lib/plan.js) but individually switchable from Settings
// → Feature Config; that's a database-backed override this static script can't see, so those
// five are covered under CORE_ADMIN_ROUTES below instead — checking only their default-enabled
// state, not the toggle itself.
const GATED_ROUTES = {
  "/blog": "blog",
  "/gallery": "gallery",
  "/news-events": "newsEvents",
  "/team": "team",
  "/cart": "cart",
  "/checkout": "cart",
  "/member/login": "members",
  "/member/signup": "members",
  "/member/forgot-password": "members",
  "/membership": "members",
  "/admin/blog": "blog",
  "/admin/gallery": "gallery",
  "/admin/news-events": "newsEvents",
  "/admin/reviews": "reviews",
  "/admin/partners": "partners",
  "/admin/team": "team",
  "/admin/certifications": "certifications",
  "/admin/member-resets": "members",
  "/admin/account-closures": "members",
  "/admin/booking-waitlist": "booking",
  "/admin/ai-settings": "ai",
  "/admin/orders": "cart",
  "/admin/members": "members",
  "/booking": "booking",
  "/admin/booking-services": "booking",
  "/admin/availability": "booking",
  "/admin/bookings": "booking",
  "/admin/discount-codes": "cart",
  "/leave-a-review": "reviews",
  "/admin/testimonials": "reviews",
};

const CORE_PUBLIC_ROUTES = [
  "/join",
  "/",
  "/products/1",
  "/admin/login",
  "/privacy-policy",
  "/terms-of-service",
];
const CORE_ADMIN_ROUTES = [
  "/admin/bangladesh",
  "/admin/endorsements",
  "/admin/applications",
  "/admin",
  "/admin/hero",
  "/admin/section-text",
  "/admin/nav",
  "/admin/site-text",
  "/admin/root-alert",
  "/admin/admin-text",
  "/admin/admin-nav",
  "/admin/products",
  "/admin/portfolio",
  "/admin/stats",
  "/admin/how-it-works",
  "/admin/about",
  "/admin/subscription",
  "/admin/social",
  "/admin/business",
  "/admin/logo",
  "/admin/legal",
];
const UNKNOWN_ROUTES_EXPECT_401 = ["/this-route-does-not-exist", "/foo/bar/baz"];

let pass = 0;
let fail = 0;

async function check(label, fn) {
  try {
    await fn();
    console.log(`  ok   ${label}`);
    pass += 1;
  } catch (err) {
    console.log(`  FAIL ${label} — ${err.message}`);
    fail += 1;
  }
}

async function statusOf(path, { redirect = "manual" } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, { redirect });
  return res.status;
}

function filesNamed(dir, name) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return filesNamed(full, name);
    return entry.name === name ? [full] : [];
  });
}

// Every signed-in-only admin page found in the source, with a sample value for [id] segments,
// plus image-like versions of the addresses that end in one. Those once skipped proxy.js.
function protectedAdminPaths() {
  const base = path.join(ROOT, "app", "admin", "(protected)");
  const paths = [];
  for (const file of filesNamed(base, "page.js")) {
    const segments = path.relative(base, path.dirname(file)).split(path.sep).filter(Boolean);
    const url = ["/admin", ...segments.map((s) => (s.startsWith("[") ? "1" : s))].join("/");
    paths.push(url);
    if (segments.at(-1)?.startsWith("[")) {
      const parent = url.slice(0, url.lastIndexOf("/"));
      paths.push(`${parent}/x.png`, `${parent}/1.svg`, `${parent}/x.pdf`);
    }
  }
  return [...new Set([...paths, "/admin/x.png", "/admin/not-a-page.jpg"])].sort();
}

// Signed out, an admin address must send the visitor to sign in, or refuse with 401.
async function checkBlockedWhenSignedOut(url) {
  const res = await fetch(`${BASE_URL}${url}`, { redirect: "manual" });
  const location = res.headers.get("location") || "";
  if ([301, 302, 303, 307, 308].includes(res.status) && location.includes("/admin/login")) return;
  if (res.status === 401) return;
  throw new Error(`got ${res.status}${location ? ` -> ${location}` : ""}`);
}

// A Server Action can be requested directly, whatever page it belongs to, so each one must check
// the sign-in itself before doing anything else. These two do so with their own message.
const ACTIONS_WITH_OWN_CHECK = ["changePasswordAction", "updateMobileAction"];

function checkAdminActionsRequireLogin() {
  const files = filesNamed(path.join(ROOT, "app", "admin"), "actions.js");
  const problems = [];
  let count = 0;
  for (const file of files) {
    const source = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    const name = path.relative(ROOT, file);
    const functions = [...source.matchAll(/^export async function (\w+)/gm)];
    if (!source.startsWith('"use server";')) problems.push(`${name}: no "use server" first line`);
    if ((source.match(/^export /gm) || []).length !== functions.length) {
      problems.push(`${name}: has an export this check can't verify`);
    }
    for (const [i, match] of functions.entries()) {
      count += 1;
      const code = source.slice(match.index, functions[i + 1]?.index);
      // The body starts after the first ") {" that ends a line.
      const opening = code.match(/\)[ \t]*\{[ \t]*\n/);
      const body = opening ? code.slice(opening.index + opening[0].length) : "";
      const guarded = ACTIONS_WITH_OWN_CHECK.includes(match[1])
        ? /^\s*const session = await getServerSession\(authOptions\);\n\s*if \(!session[^\n]*\{\n\s*return /.test(body)
        : /^\s*await requireAdmin\(\);\n/.test(body) && source.includes('from "@/lib/requireAdmin"');
      if (!guarded) problems.push(`${name}: ${match[1]} does not check the sign-in first`);
    }
  }
  if (count === 0) problems.push("no admin actions found");
  if (problems.length) throw new Error(problems.join("; "));
  return count;
}

async function main() {
  console.log(`Smoke testing ${BASE_URL} (expecting plan: ${TEST_PLAN})\n`);

  console.log("Core public routes (always 200, any plan):");
  for (const path of CORE_PUBLIC_ROUTES) {
    await check(path, async () => {
      const status = await statusOf(path, { redirect: "follow" });
      if (status !== 200) throw new Error(`got ${status}`);
    });
  }

  console.log("\nCore admin routes with no session (always redirect to login, any plan):");
  for (const path of CORE_ADMIN_ROUTES) {
    await check(path, async () => {
      const status = await statusOf(path);
      if (![301, 302, 307, 308].includes(status)) {
        throw new Error(`got ${status}, expected a redirect`);
      }
    });
  }

  console.log("\nPlan-gated routes (expect 200/redirect if included, 401 if not):");
  for (const [path, moduleName] of Object.entries(GATED_ROUTES)) {
    const isAdminRoute = path.startsWith("/admin");
    await check(`${path}  [${moduleName}]`, async () => {
      const status = await statusOf(path, { redirect: isAdminRoute ? "manual" : "follow" });
      if (moduleEnabled(moduleName)) {
        const ok = isAdminRoute ? [301, 302, 307, 308].includes(status) : status === 200;
        if (!ok) {
          throw new Error(
            `got ${status}, expected ${isAdminRoute ? "a redirect (module enabled)" : "200 (module enabled)"}`
          );
        }
      } else if (status !== 401) {
        throw new Error(`got ${status}, expected 401 (module not in "${TEST_PLAN}" plan)`);
      }
    });
  }

  console.log("\nUnrecognized routes (expect 401 Site Unavailable):");
  for (const path of UNKNOWN_ROUTES_EXPECT_401) {
    await check(path, async () => {
      const status = await statusOf(path, { redirect: "follow" });
      if (status !== 401) throw new Error(`got ${status}`);
    });
  }

  console.log("\nEvery admin address with no session, including image-like ones:");
  for (const url of protectedAdminPaths()) {
    await check(url, () => checkBlockedWhenSignedOut(url));
  }

  console.log("\nAdmin Server Actions (source files):");
  await check("every admin Server Action checks the sign-in first", async () => {
    console.log(`       ${checkAdminActionsRequireLogin()} actions checked`);
  });

  console.log(`\n${pass} passed, ${fail} failed`);
  if (fail > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Smoke test crashed:", err);
  process.exit(1);
});
