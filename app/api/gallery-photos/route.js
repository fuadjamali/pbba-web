import { NextResponse } from "next/server";
import { getPhotosPage } from "@/lib/gallery";

const MAX_LIMIT = 60;

// Backs the public /gallery page's infinite scroll (components/GalleryGrid.js) — a gallery with
// hundreds of photos only ever loads one page of images at a time instead of the whole set.
// Public route: no admin session required, same as the /gallery page itself (see proxy.js and
// lib/plan.js, which gate this by the same "gallery" module).
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const tag = searchParams.get("tag") || null;
  const year = parseInt(searchParams.get("year"), 10) || null;
  const month = parseInt(searchParams.get("month"), 10) || null;
  const search = searchParams.get("search")?.trim() || null;
  const offset = Math.max(0, parseInt(searchParams.get("offset"), 10) || 0);
  const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(searchParams.get("limit"), 10) || 24));

  const { photos, hasMore } = await getPhotosPage({ tag, year, month, search, offset, limit });
  return NextResponse.json({ photos, hasMore });
}
