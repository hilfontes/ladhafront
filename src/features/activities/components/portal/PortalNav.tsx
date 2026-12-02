"use client";

import { CalendarDaysIcon, TicketIcon, WalletIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

const ITEMS: ReadonlyArray<{ label: string; short: string; href: string; icon: LucideIcon }> = [
  { label: "Pagamentos", short: "Pagamentos", href: ROUTES.portal.payments, icon: WalletIcon },
  { label: "Actividades", short: "Actividades", href: ROUTES.portal.activities, icon: CalendarDaysIcon },
  { label: "Os meus ingressos", short: "Ingressos", href: ROUTES.portal.tickets, icon: TicketIcon },
];

/** Navegação do portal (telemóvel primeiro: três separadores por baixo do cabeçalho). */
export function PortalNav() {
  return (
    <Suspense fallback={<Links active={null} />}>
      <ActiveLinks />
    </Suspense>
  );
}

function ActiveLinks() {
  const pathname = usePathname();
  const active = ITEMS.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  return <Links active={active?.href ?? null} />;
}

function Links({ active }: { active: string | null }) {
  return (
    <nav aria-label="Portal do associado" className="mx-auto grid max-w-3xl grid-cols-3 gap-1 px-2 pb-1.5">
      {ITEMS.map((item) => {
        const isActive = item.href === active;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-full px-2 py-1.5 text-sm font-semibold transition-colors",
              isActive ? "bg-primary text-primary-foreground" : "text-foreground/70 hover:bg-muted",
            )}
          >
            <Icon className="size-4 shrink-0" />
            <span className="sm:hidden">{item.short}</span>
            <span className="hidden sm:inline">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
