import { NextResponse } from "next/server";
import { createEnquiry, enquiryReference, isRateLimited, readEnquiry } from "@/lib/enquiries";

export async function POST(request) {
  const body = await request.json().catch(() => null);

  // Honeypot: people never see this field, so anything in it came from a bot. Answer as if it
  // worked, and save nothing.
  if (body?.website) {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const { data, error } = readEnquiry(body);
  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }

  if (await isRateLimited(data.email)) {
    return NextResponse.json(
      { error: "Too many enquiries just now. Please try again in a few minutes." },
      { status: 429 }
    );
  }

  const id = await createEnquiry(data);

  return NextResponse.json({ ok: true, reference: enquiryReference(id) }, { status: 201 });
}
