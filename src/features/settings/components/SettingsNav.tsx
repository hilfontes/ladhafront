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
export function SettingsNav() {
  return (
    <Suspense fallback={<Links active={null} />}>
      <ActiveLinks />
    </Suspense>
  );
}

function ActiveLinks() {
  const pathname = usePathname();
  return <Links active={ITEMS.find((i) => pathname.startsWith(i.href))?.href ?? null} />;
}

function Links({ active }: { active: string | null }) {
  return (
    <nav aria-label="Configurações" className="-mx-1 flex gap-1 overflow-x-auto border-b px-1 pb-3">
      {ITEMS.map((item) => (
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
