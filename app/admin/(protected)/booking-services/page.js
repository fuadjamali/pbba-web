import Link from "next/link";
import { getBookingServices } from "@/lib/bookingServices";
import { deleteBookingServiceAction } from "./actions";
import DeleteButton from "@/components/DeleteButton";

export const dynamic = "force-dynamic";

export default async function AdminBookingServicesPage() {
  const services = await getBookingServices();

  return (
    <div className="w-full max-w-4xl px-6">
      <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-foreground">Booking services</h1>
            <p className="mt-1 text-sm text-muted">
              Bookable on the public /booking page, in this order. Set weekly availability at{" "}
              <a href="/admin/availability" className="text-accent hover:underline">
                Availability
              </a>
              .
            </p>
          </div>
          <Link
            href="/admin/booking-services/new"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Add service
          </Link>
        </div>

        {services.length === 0 ? (
          <p className="mt-6 text-sm text-muted">No services yet.</p>
        ) : (
          <div className="mt-6 space-y-3">
            {services.map((service) => (
              <div
                key={service.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border p-4"
              >
                <div className="flex items-center gap-4">
                  {service.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={service.image}
                      alt=""
                      className="h-14 w-20 rounded-md object-cover"
                    />
                  )}
                  <div>
                    <p className="font-semibold text-foreground">
                      {service.name}
                      {!service.active && (
                        <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                          Inactive
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-muted">
                      {service.duration_minutes} min
                      {service.price ? ` · ${service.price}` : ""} · order{" "}
                      {service.display_order}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <a
                    href={`/admin/booking-services/${service.id}`}
                    className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-alt"
                  >
                    View
                  </a>
                  <a
                    href={`/admin/booking-services/${service.id}/edit`}
                    className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-alt"
                  >
                    Edit
                  </a>
                  <form action={deleteBookingServiceAction}>
                    <input type="hidden" name="id" value={service.id} />
                    <DeleteButton
                      confirmMessage={`Delete "${service.name}"? This can't be undone.`}
                      className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-surface-alt dark:text-red-400"
                    />
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
