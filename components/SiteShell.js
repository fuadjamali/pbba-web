import SiteHeader from "@/components/SiteHeader";
import TopBar from "@/components/TopBar";
import SiteFooter from "@/components/SiteFooter";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import BackToTopButton from "@/components/BackToTopButton";
import { getBusinessInfo } from "@/lib/businessInfo";
import { getContactInfo } from "@/lib/contactInfo";
import { getModuleStates, isEnabled } from "@/lib/plan";
import { getSiteNav } from "@/lib/siteNav";

// The frame every public page other than the home page sits in: the same top menu and footer.
// Not used by the admin area, member pages or "Site Unavailable". The home page builds its own,
// because its footer takes part in the admin-chosen section order.
export default async function SiteShell({ children }) {
  const [business, contactInfo, moduleStates] = await Promise.all([
    getBusinessInfo(),
    getContactInfo(),
    getModuleStates(),
  ]);
  const nav = await getSiteNav(moduleStates, contactInfo);
  const footerEnabled = isEnabled("footer", moduleStates);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <TopBar />
      <SiteHeader
        nav={nav}
        businessName={business.name}
        cartEnabled={isEnabled("cart", moduleStates)}
        membersEnabled={isEnabled("members", moduleStates)}
        footerEnabled={footerEnabled}
      />
      <div className="flex-1">{children}</div>
      {footerEnabled && <SiteFooter />}
      {footerEnabled && <FloatingWhatsApp />}
      <BackToTopButton />
    </div>
  );
}
