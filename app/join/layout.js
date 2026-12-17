import SiteShell from "@/components/SiteShell";

export default function JoinLayout({ children }) {
  return (
    <SiteShell>
      <main className="mx-auto max-w-3xl px-6 py-16">{children}</main>
    </SiteShell>
  );
}
