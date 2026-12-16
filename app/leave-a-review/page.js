import TestimonialForm from "@/components/TestimonialForm";
import { getActiveMemberSession } from "@/lib/memberSession";
import SiteShell from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export default async function LeaveAReviewPage() {
  const member = await getActiveMemberSession();

  return (
    <SiteShell>

      <main className="mx-auto max-w-lg px-6 py-16">
        <h1 className="text-3xl font-bold">Leave us a review</h1>
        <p className="mt-2 text-muted">
          Tell us about your experience — we read every one, and approved reviews are shown
          publicly on the site.
        </p>

        <TestimonialForm member={member} />
      </main>
    </SiteShell>
  );
}
