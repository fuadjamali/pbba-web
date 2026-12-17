import BangladeshForm from "@/components/BangladeshForm";
import { getBangladeshInfo, PHOTO_SLOTS } from "@/lib/bangladesh";

export const dynamic = "force-dynamic";

export default async function AdminBangladeshPage() {
  const info = await getBangladeshInfo();

  return (
    <div className="w-full max-w-lg px-6">
      <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-xl font-bold text-foreground">About Bangladesh section</h1>
        <p className="mt-1 text-sm text-muted">A home page section with a map and photos.</p>
        <BangladeshForm info={info} photoSlots={PHOTO_SLOTS} />
      </div>
    </div>
  );
}
