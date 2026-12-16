import SiteShell from "@/components/SiteShell";
import { getContentMaxWClass } from "@/lib/homeLayout";

export default async function GalleryLayout({ children }) {
  const contentMaxW = await getContentMaxWClass("max-w-6xl");
  return (
    <SiteShell>
      <main className={`mx-auto ${contentMaxW} px-6 py-16`}>{children}</main>
    </SiteShell>
  );
}
