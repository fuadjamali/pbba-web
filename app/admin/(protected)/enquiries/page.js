import { enquiryReference, getEnquiries } from "@/lib/enquiries";

export const dynamic = "force-dynamic";

export default async function EnquiriesPage() {
  const enquiries = await getEnquiries().catch(() => []);

  return (
    <div className="w-full max-w-4xl px-6">
      <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-xl font-bold text-foreground">Enquiries</h1>
        <p className="mt-1 text-sm text-muted">
          {enquiries.length === 0
            ? "No enquiries yet."
            : `${enquiries.length} enquir${enquiries.length === 1 ? "y" : "ies"} received.`}
        </p>

        {enquiries.length > 0 && (
          <div className="mt-6 space-y-4">
            {enquiries.map((enquiry) => (
              <div key={enquiry.id} className="rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-semibold text-foreground">{enquiry.name}</p>
                  <p className="text-xs text-muted">
                    {new Date(enquiry.created_at).toLocaleString()}
                  </p>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {enquiry.email}
                  {enquiry.phone ? ` · ${enquiry.phone}` : ""}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {enquiryReference(enquiry.id)}
                  {enquiry.company ? ` · ${enquiry.company}` : ""}
                </p>
                <p className="mt-3 whitespace-pre-line text-sm text-foreground">{enquiry.message}</p>
                <p className="mt-2 text-xs text-muted">
                  {enquiry.consent_at ? "Privacy box ticked" : "Received before the privacy box was added"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
