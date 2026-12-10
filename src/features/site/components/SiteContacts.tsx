import { MailIcon, MapPinIcon, PhoneIcon, PrinterIcon } from "lucide-react";
import { connection } from "next/server";

import { Skeleton } from "@/components/ui/skeleton";
import { getOrganization } from "@/features/settings/queries/settings.queries";
import { logger } from "@/lib/logger";
import { FALLBACK_CONTACTS } from "../content";

type Contacts = typeof FALLBACK_CONTACTS;

/** Contactos da sede — lidos de Configurações → Organização (UC-19). */
export async function SiteContacts() {
  // Fora do try: na pré-renderização isto suspende e o React trata-o.
  await connection();

  let contacts: Contacts = FALLBACK_CONTACTS;
  try {
    const organization = await getOrganization();
    contacts = {
      name: organization.name,
      address: organization.address,
      phones: organization.phones,
      fax: organization.fax,
      email: organization.email,
    };
  } catch (err) {
    logger.warn({ err: String(err) }, "Site contacts: using fallback (API unavailable)");
  }

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    "Hospital Pediátrico David Bernardino, Luanda",
  )}`;

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      <ContactItem icon={<MapPinIcon className="size-5" />} label="Morada" className="sm:col-span-2">
        <span>{contacts.address}</span>
        <a href={mapsUrl} target="_blank" rel="noreferrer" className="mt-1 block text-sm font-semibold text-brand-wine hover:underline">
          Ver no mapa
        </a>
      </ContactItem>
      <ContactItem icon={<PhoneIcon className="size-5" />} label="Telefone">
        {contacts.phones}
      </ContactItem>
      {contacts.fax && (
        <ContactItem icon={<PrinterIcon className="size-5" />} label="Fax">
          {contacts.fax}
        </ContactItem>
      )}
      {contacts.email && (
        <ContactItem icon={<MailIcon className="size-5" />} label="Email">
          <a href={`mailto:${contacts.email}`} className="hover:underline">
            {contacts.email}
          </a>
        </ContactItem>
      )}
    </ul>
  );
}

function ContactItem({
  icon,
  label,
  className,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <li className={`flex gap-4 rounded-2xl border bg-card p-5 shadow-xs ${className ?? ""}`}>
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-wine/10 text-brand-wine">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
        <div className="mt-1 font-medium">{children}</div>
      </div>
    </li>
  );
}

export function SiteContactsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2" aria-busy aria-label="A carregar contactos">
      <Skeleton className="h-28 rounded-2xl sm:col-span-2" />
      <Skeleton className="h-24 rounded-2xl" />
      <Skeleton className="h-24 rounded-2xl" />
    </div>
  );
}
