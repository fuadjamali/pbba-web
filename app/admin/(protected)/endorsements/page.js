import Link from "next/link";
import { getEndorsements } from "@/lib/endorsements";

export const dynamic = "force-dynamic";

export default async function EndorsementsPage() {
  const endorsements = await getEndorsements();

  return (
    <div className="w-full max-w-3xl px-6">
      <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-foreground">Messages of Support</h1>
          <Link href="/admin/endorsements/new" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">
            Add message
          </Link>
        </div>
        <p className="mt-1 text-sm text-muted">Quotes shown on the home page.</p>

        {endorsements.length === 0 ? (
          <p className="mt-6 text-sm text-muted">No messages yet.</p>
        ) : (
          <div className="mt-6 space-y-3">
            {endorsements.map((item) => (
              <Link key={item.id} href={`/admin/endorsements/${item.id}/edit`} className="block rounded-lg border border-border p-4 hover:bg-surface-alt">
                <p className="font-semibold text-foreground">{item.name}</p>
                <p className="text-sm text-muted">
                  {[item.job_title, item.organisation].filter(Boolean).join(", ")}
                </p>
                <p className="mt-2 line-clamp-2 text-sm text-foreground">{item.quote}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
