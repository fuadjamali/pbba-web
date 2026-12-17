import DeleteButton from "@/components/DeleteButton";
import MembershipTextForm from "@/components/MembershipTextForm";
import {
  applicationReference,
  getApplications,
  getMembershipFormText,
  REGISTRATION_TYPES,
} from "@/lib/membershipApplications";
import { deleteApplicationAction } from "./actions";

export const dynamic = "force-dynamic";

const typeLabel = (value) => REGISTRATION_TYPES.find((t) => t.value === value)?.label || value;

export default async function ApplicationsPage() {
  const [applications, text] = await Promise.all([getApplications(), getMembershipFormText()]);

  return (
    <div className="w-full max-w-4xl px-6">
      <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-xl font-bold text-foreground">Membership Applications</h1>
        <p className="mt-1 text-sm text-muted">
          {applications.length === 0
            ? "No applications yet."
            : `${applications.length} application${applications.length === 1 ? "" : "s"} received.`}
        </p>

        <details className="mt-4 rounded-lg border border-border p-4">
          <summary className="cursor-pointer text-sm font-semibold text-foreground">
            Edit the wording on the join page
          </summary>
          <MembershipTextForm text={text} />
        </details>

        {applications.length > 0 && (
          <div className="mt-6 space-y-4">
            {applications.map((application) => (
              <div key={application.id} className="rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-semibold text-foreground">{application.name}</p>
                  <p className="text-xs text-muted">
                    {new Date(application.created_at).toLocaleString()}
                  </p>
                </div>
                <p className="mt-1 text-sm text-muted">
                  <a href={`mailto:${application.email}`} className="hover:text-accent">
                    {application.email}
                  </a>
                  {" · "}
                  {application.phone}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {applicationReference(application.id)} · {typeLabel(application.registration_type)}
                  {application.company ? ` · ${application.company}` : ""}
                </p>
                <form action={deleteApplicationAction} className="mt-3">
                  <input type="hidden" name="id" value={application.id} />
                  <DeleteButton
                    confirmMessage={`Delete the application from ${application.name}? This can't be undone.`}
                    className="text-sm font-medium text-red-600 hover:underline dark:text-red-400"
                  />
                </form>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
