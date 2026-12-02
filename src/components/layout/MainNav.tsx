"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, Suspense } from "react";

import type { NavItem } from "@/constants/routes";
import { cn } from "@/lib/utils";

interface MainNavProps {
  items: readonly NavItem[];
  className?: string;
  /** Contadores por item (ex.: pagamentos por confirmar), vindos do servidor. */
  badges?: Partial<Record<string, ReactNode>>;
}

/**
 * Navegação principal. O item activo depende do caminho (só conhecido no
 * pedido nas rotas dinâmicas), por isso fica em <Suspense> com a mesma
 * navegação, sem destaque, como fallback.
 */
export function MainNav(props: MainNavProps) {
  return (
    <Suspense fallback={<NavLinks {...props} activeHref={null} />}>
      <ActiveNav {...props} />
    </Suspense>
  );
}

function ActiveNav(props: MainNavProps) {
  const pathname = usePathname();
  const active = props.items.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  return <NavLinks {...props} activeHref={active?.href ?? null} />;
}

function NavLinks({ items, className, badges, activeHref }: MainNavProps & { activeHref: string | null }) {
  return (
    <nav aria-label="Navegação principal" className={cn("flex items-center gap-1", className)}>
      {items.map((item) => {
        const isActive = item.href === activeHref;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
              isActive ? "text-primary" : "text-foreground/70 hover:bg-muted hover:text-foreground",
            )}
          >
            {item.label}
            {badges?.[item.href]}
          </Link>
        );
      })}
    </nav>
  );
}
