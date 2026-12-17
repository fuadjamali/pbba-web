import { IconMail, IconMapPin, IconPhone } from "@tabler/icons-react";
import Logo from "@/components/Logo";
import SocialLinks from "@/components/SocialLinks";
import { getBranding } from "@/lib/branding";
import { getBusinessInfo } from "@/lib/businessInfo";
import { getContactInfo } from "@/lib/contactInfo";
import { getAllLegalPages } from "@/lib/legalPages";
import { getSectionHeadings } from "@/lib/sectionHeadings";
import { getSocialSettings, getWhatsappHref } from "@/lib/socialSettings";
import { getNavTree } from "@/lib/navItems";
import { getModuleStates, isEnabled, isPublicPathEnabled } from "@/lib/plan";
import { parseOffices } from "@/lib/offices";

const linkClass = "text-gray-300 hover:text-white";
const headingClass = "text-xs font-semibold uppercase tracking-wider text-gray-400";

// The footer of the home page and every other public page: a call-to-action band, then company,
// menu and contact columns, then copyright and legal links. Callers decide whether to show it
// (Feature Config's "footer" switch). The band's text is the "Footer" entry in Section Text.
// `hideCallToAction`: the home page leaves out the "Join" strip when its own join band is shown.
export default async function SiteFooter({ style, hideCallToAction = false }) {
  const [business, { footer }, social, legalPages, contact, navTree, states, branding] = await Promise.all([
    getBusinessInfo(),
    getSectionHeadings(),
    getSocialSettings(),
    getAllLegalPages(),
    getContactInfo(),
    getNavTree(),
    getModuleStates(),
    getBranding(),
  ]);
  const whatsappHref = getWhatsappHref(social, social.footer_whatsapp_message || social.whatsapp_message);
  const publishedLegalPages = legalPages.filter((p) => p.enabled);
  const externalPrivacy = publishedLegalPages.some((p) => p.slug === "privacy-policy")
    ? null
    : business.privacy_url;
  const offices = contact.enabled ? parseOffices(contact.offices) : [];
  const canJoin = isEnabled("joinForm", states);
  const ctaHref = canJoin
    ? "/join"
    : isEnabled("enquiryForm", states)
      ? "/#enquiry"
      : contact.enabled
        ? "/#contact-info"
        : null;
  // The top menu flattened, without switched-off features. Section links go via the home page.
  const menu = navTree
    .flatMap((item) => item.children || [item])
    .filter((item) =>
      item.href === "#contact-info" ? contact.enabled : isPublicPathEnabled(item.href, states)
    )
    .map((item) => ({ ...item, href: item.href.startsWith("#") ? `/${item.href}` : item.href }));

  return (
    <footer id="contact" className="relative overflow-hidden bg-footer text-white" style={style}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full bg-accent opacity-20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-primary opacity-25 blur-3xl"
      />

      {/* Call to action */}
      {!hideCallToAction && (
      <div className="relative border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 py-12 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold">{footer.heading}</h2>
            {footer.subheading && <p className="mt-2 text-gray-300">{footer.subheading}</p>}
          </div>
          <div className="flex flex-wrap gap-3">
            {ctaHref && (
              <a
                href={ctaHref}
                className="shine rounded-full bg-white px-6 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-200"
              >
                {canJoin ? "Apply to join" : "Get in touch"}
              </a>
            )}
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-white/40 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                Chat on WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>

      )}

      {/* Columns */}
      <div className="relative mx-auto grid max-w-7xl gap-10 px-6 py-14 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div>
          {/* An uploaded logo stands on its own, on a white tile so dark lettering can be read. */}
          {branding.logo_url ? (
            <span className="inline-block rounded-lg bg-white p-3">
              <img src={branding.logo_url} alt={business.name} className="h-[83px] w-auto" />
            </span>
          ) : (
            <p className="flex items-center gap-2 text-lg font-bold">
              <Logo className="h-7 w-7" />
              {business.name}
            </p>
          )}
          {business.tagline && <p className="mt-4 text-gray-300">{business.tagline}</p>}
          {/* COMPONENT: social-links (optional) */}
          <div className="-mt-4 [&>div]:justify-start">
            <SocialLinks />
          </div>
        </div>

        {menu.length > 0 && (
          <nav aria-label="Footer">
            <p className={headingClass}>Explore</p>
            <ul className="mt-4 space-y-2.5">
              {menu.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className={linkClass}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {contact.enabled && (
          <div>
            <p className={headingClass}>Contact</p>
            <ul className="mt-4 space-y-2.5">
              {contact.phone && (
                <li>
                  <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className={`inline-flex items-center gap-2 ${linkClass}`}>
                    <IconPhone size={15} aria-hidden="true" />
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact.email && (
                <li>
                  <a href={`mailto:${contact.email}`} className={`inline-flex items-center gap-2 ${linkClass}`}>
                    <IconMail size={15} aria-hidden="true" />
                    {contact.email}
                  </a>
                </li>
              )}
              {offices.map((office) => (
                <li key={office.name || office.address} className="flex gap-2 text-gray-300">
                  <IconMapPin size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <span>
                    {office.name && <span className="block text-white">{office.name}</span>}
                    <span className="text-xs text-gray-400">{office.address}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Copyright and legal links (only pages published at /admin/legal) */}
      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-6 text-xs text-gray-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {business.copyright_text || `© ${new Date().getFullYear()} ${business.name}. All rights reserved.`}
            {externalPrivacy && (
              <a href={externalPrivacy} target="_blank" rel="noopener noreferrer" className="ml-3 underline hover:text-white">
                Privacy Policy
              </a>
            )}
          </p>
          {publishedLegalPages.length > 0 && (
            <p className="flex gap-4">
              {publishedLegalPages.map((page) => (
                <a key={page.slug} href={`/${page.slug}`} className="hover:text-white">
                  {page.title}
                </a>
              ))}
            </p>
          )}
          <p>
            Designed and developed by{" "}
            <a
              href="https://www.linkedin.com/in/fuad-jamali-181b3694/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              Fuad Jamali
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
