import CheckoutForm from "@/components/CheckoutForm";
import { getActiveMemberSession } from "@/lib/memberSession";
import SiteShell from "@/components/SiteShell";

export default async function CheckoutPage() {
  const member = await getActiveMemberSession();

  return (
    <SiteShell>

      <main className="mx-auto max-w-2xl px-6 py-16">
        <h1 className="text-3xl font-bold">Checkout</h1>
        <p className="mt-2 text-muted">
          This site doesn&apos;t take payment online — place your order below and we&apos;ll be
          in touch to arrange payment.
        </p>

        <CheckoutForm member={member} />
      </main>
    </SiteShell>
  );
}
