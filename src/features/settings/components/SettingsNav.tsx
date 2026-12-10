"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: ROUTES.settingsSections.billing, label: "Jóia e Quotas" },
  { href: ROUTES.settingsSections.users, label: "Utilizadores" },
  { href: ROUTES.settingsSections.organization, label: "Organização" },
  { href: ROUTES.settingsSections.reference, label: "Tabelas de referência" },
  { href: ROUTES.settingsSections.system, label: "Parâmetros do sistema" },
  { href: ROUTES.settingsSections.terms, label: "Termos e Privacidade" },
] as const;

/** Separadores das configurações (UC-06, UC-19). */
/** `superAdmin` false: sem "Utilizadores" (gestão de administradores só do Super Admin, UC-19). */
export function SettingsNav({ superAdmin = true }: { superAdmin?: boolean }) {
  const items = superAdmin ? ITEMS : ITEMS.filter((i) => i.href !== ROUTES.settingsSections.users);
  return (
    <Suspense fallback={<Links items={items} active={null} />}>
      <ActiveLinks items={items} />
    </Suspense>
  );
}

type Item = (typeof ITEMS)[number];

function ActiveLinks({ items }: { items: readonly Item[] }) {
  const pathname = usePathname();
  return <Links items={items} active={items.find((i) => pathname.startsWith(i.href))?.href ?? null} />;
}

function Links({ items, active }: { items: readonly Item[]; active: string | null }) {
  return (
    <nav aria-label="Configurações" className="-mx-1 flex gap-1 overflow-x-auto border-b px-1 pb-3">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.href === active ? "page" : undefined}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors",
            item.href === active ? "bg-primary text-primary-foreground" : "text-foreground/70 hover:bg-muted",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
