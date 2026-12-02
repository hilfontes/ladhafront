import Link from "next/link";

import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

export const MEMBER_TABS = [
  { id: "ficha", label: "Ficha" },
  { id: "quotas", label: "Quotas" },
  { id: "pagamentos", label: "Pagamentos" },
  { id: "ingressos", label: "Ingressos" },
  { id: "acesso", label: "Acesso" },
  { id: "historico", label: "Histórico" },
] as const;

export type MemberTabId = (typeof MEMBER_TABS)[number]["id"];

export function parseMemberTab(value: string | string[] | undefined): MemberTabId {
  const tab = Array.isArray(value) ? value[0] : value;
  return MEMBER_TABS.some((t) => t.id === tab) ? (tab as MemberTabId) : "ficha";
}

/** Separadores do detalhe (UC-02) como links (?tab=) — partilháveis e sem JS. */
export function MemberTabsNav({ memberId, active }: { memberId: string; active: MemberTabId }) {
  return (
    <nav aria-label="Secções do associado" className="overflow-x-auto">
      <ul className="flex w-fit gap-1 rounded-full bg-muted p-1">
        {MEMBER_TABS.map((tab) => (
          <li key={tab.id}>
            <Link
              href={ROUTES.members.detail(memberId, tab.id === "ficha" ? undefined : tab.id)}
              aria-current={tab.id === active ? "page" : undefined}
              scroll={false}
              className={cn(
                "block rounded-full px-4 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors",
                tab.id === active ? "bg-card text-primary shadow-sm" : "text-foreground/70 hover:text-foreground",
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
