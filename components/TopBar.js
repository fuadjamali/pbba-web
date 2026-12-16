import { IconMail, IconMapPin, IconPhone } from "@tabler/icons-react";
import { getContactInfo } from "@/lib/contactInfo";
import { parseOffices } from "@/lib/offices";

// Thin contact strip above the main menu on public pages: phone, email and office cities.
// Everything comes from Admin → Contact Us; it hides itself if none of it is filled in.
export default async function TopBar() {
  const contact = await getContactInfo();
  if (!contact?.enabled) return null;
  const cities = parseOffices(contact.offices)
    .map((office) => office.name.replace(/\s+office$/i, "").trim())
    .filter(Boolean);
  if (!contact.phone && !contact.email && cities.length === 0) return null;

  return (
    <div className="border-b border-border bg-surface-alt text-xs text-muted">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-1.5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          {contact.phone && (
            <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="inline-flex items-center gap-1.5 hover:text-accent">
              <IconPhone size={14} aria-hidden="true" />
              {contact.phone}
            </a>
          )}
          {contact.email && (
            <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-1.5 hover:text-accent">
              <IconMail size={14} aria-hidden="true" />
              {contact.email}
            </a>
          )}
        </div>
        {cities.length > 0 && (
          <p className="hidden items-center gap-1.5 md:inline-flex">
            <IconMapPin size={14} aria-hidden="true" />
            {cities.join(" · ")}
          </p>
        )}
      </div>
    </div>
  );
}
