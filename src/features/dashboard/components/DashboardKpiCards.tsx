import { HandCoinsIcon, HourglassIcon, TrendingDownIcon, TrendingUpIcon, UserCheckIcon, UsersIcon } from "lucide-react";

import { connection } from "next/server";

import { SectionError } from "@/components/feedback/SectionError";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { formatKzShort, formatPercent } from "@/lib/format";
import { logger } from "@/lib/logger";
import { getDashboardSummary } from "../queries/get-dashboard-summary";
import type { DashboardSummary } from "../schemas/dashboard-summary.schema";
import { KpiCard } from "./KpiCard";

const GRID = "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4";

/** Indicadores do dashboard (UC-17). Server Component — dados sempre frescos. */
export async function DashboardKpiCards() {
  // Fora do try: na pré-renderização isto suspende e o React trata-o.
  await connection();

  let summary: DashboardSummary;
  try {
    summary = await getDashboardSummary();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load dashboard summary");
    return <SectionError title="Não foi possível carregar os indicadores." />;
  }

  const { members, pendingPayments, confirmedRevenue } = summary;

  return (
    <div className={GRID}>
      <KpiCard
        label="Associados activos"
        value={members.active}
        icon={UsersIcon}
        tone="blue"
        href={ROUTES.members.list}
        hint={
          members.newThisMonth > 0
            ? `+${members.newThisMonth} admitido${members.newThisMonth === 1 ? "" : "s"} este mês`
            : "Sem admissões este mês"
        }
      />
      <KpiCard
        label="Quotas em dia"
        value={formatPercent(members.upToDateRate)}
        icon={UserCheckIcon}
        tone="green"
        hint={
          <span>
            {members.upToDate} em dia ·{" "}
            <span className={members.inArrears > 0 ? "font-medium text-brand-red" : undefined}>
              {members.inArrears} em atraso
            </span>
          </span>
        }
      />
      <KpiCard
        label="Pagamentos por confirmar"
        value={pendingPayments.count}
        icon={HourglassIcon}
        tone="wine"
        href={`${ROUTES.dashboard}?status=PENDING#pagamentos`}
        hint={`${formatKzShort(pendingPayments.total)} a aguardar confirmação`}
      />
      <KpiCard
        label="Receita confirmada (mês)"
        value={formatKzShort(confirmedRevenue.current)}
        icon={HandCoinsIcon}
        tone="red"
        hint={<RevenueTrend current={confirmedRevenue.current} previous={confirmedRevenue.previous} />}
      />
    </div>
  );
}

function RevenueTrend({ current, previous }: { current: number; previous: number }) {
  if (previous === 0) return <span>Sem receita no mês anterior</span>;
  const change = (current - previous) / previous;
  const isUp = change >= 0;
  const Icon = isUp ? TrendingUpIcon : TrendingDownIcon;
  return (
    <span className="inline-flex items-center gap-1">
      <Icon className={isUp ? "size-3.5 text-success" : "size-3.5 text-brand-red"} />
      <span className={isUp ? "font-medium text-success" : "font-medium text-brand-red"}>
        {isUp ? "+" : ""}
        {formatPercent(change)}
      </span>
      vs. mês anterior ({formatKzShort(previous)})
    </span>
  );
}

export function DashboardKpiCardsSkeleton() {
  return (
    <div className={GRID} aria-busy aria-label="A carregar indicadores">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-[118px] rounded-2xl" />
      ))}
    </div>
  );
}
