import { getLegalPage } from "@/lib/legalPages";
import SiteShell from "@/components/SiteShell";

// Shared by app/privacy-policy/page.js and app/terms-of-service/page.js — same header/footer
// shell as every other simple public page (e.g. leave-a-review), just parameterized by slug.
export default async function LegalPageView({ slug }) {
  const page = await getLegalPage(slug);

  return (
    <SiteShell>

      <main className="mx-auto max-w-2xl px-6 py-16">
        {page?.enabled ? (
          <>
            <h1 className="text-3xl font-bold">{page.title}</h1>
            <p className="mt-2 text-xs text-muted">
              Last updated {new Date(page.updated_at).toLocaleDateString()}
            </p>
            <div className="mt-8 whitespace-pre-line text-muted">{page.body}</div>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold">Page not available</h1>
            <p className="mt-2 text-muted">This page hasn&apos;t been published yet.</p>
          </>
        )}
      </main>
    </SiteShell>
  );
}
