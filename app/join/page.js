import { IconCircleCheck } from "@tabler/icons-react";
import MembershipForm from "@/components/MembershipForm";
import { getBusinessInfo } from "@/lib/businessInfo";
import { getAllLegalPages } from "@/lib/legalPages";
import { getMembershipFormText, REGISTRATION_TYPES } from "@/lib/membershipApplications";
import { buildListMetadata } from "@/lib/pageMetadata";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const text = await getMembershipFormText();
  return buildListMetadata({
    title: text.heading,
    description: text.intro.split("\n")[0],
    path: "/join",
  });
}

export default async function JoinPage() {
  const [text, legalPages, business] = await Promise.all([
    getMembershipFormText(),
    getAllLegalPages(),
    getBusinessInfo(),
  ]);
  const benefits = text.benefits.split("\n").map((line) => line.trim()).filter(Boolean);
  const hasPrivacy = legalPages.some((p) => p.slug === "privacy-policy" && p.enabled);

  return (
    <div>
      <h1 className="text-center text-3xl font-bold">{text.heading}</h1>
      <p className="mt-4 whitespace-pre-line text-muted">{text.intro}</p>

      {benefits.length > 0 && (
        <ul className="mt-6 space-y-2">
          {benefits.map((benefit) => (
            <li key={benefit} className="flex items-start gap-2">
              <IconCircleCheck size={20} className="mt-0.5 shrink-0 text-accent" />
              {benefit}
            </li>
          ))}
        </ul>
      )}

      <MembershipForm
        types={REGISTRATION_TYPES}
        terms={text.terms}
        privacyHref={hasPrivacy ? "/privacy-policy" : business.privacy_url}
      />
    </div>
  );
}
