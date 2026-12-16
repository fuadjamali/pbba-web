import BookingFlow from "@/components/BookingFlow";
import { getActiveMemberSession } from "@/lib/memberSession";
import { getActiveBookingServices } from "@/lib/bookingServices";
import SiteShell from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export default async function BookingPage() {
  const [member, services] = await Promise.all([
    getActiveMemberSession(),
    getActiveBookingServices(),
  ]);

  return (
    <SiteShell>

      <main className="mx-auto max-w-2xl px-6 py-16">
        <h1 className="text-3xl font-bold">Book an appointment</h1>
        <p className="mt-2 text-muted">
          Choose a service, pick a time that works for you, and we&apos;ll confirm your booking.
        </p>

        <BookingFlow services={services} member={member} />
      </main>
    </SiteShell>
  );
}
