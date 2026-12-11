import {
  HandCoinsIcon,
  HeartPulseIcon,
  HourglassIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  UserCheckIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";

import { connection } from "next/server";

import { SectionError } from "@/components/feedback/SectionError";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { formatKzShort, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { logger } from "@/lib/logger";
import { getDashboardSummary } from "../queries/get-dashboard-summary";
import type { DashboardSummary } from "../schemas/dashboard-summary.schema";
import { KpiCard } from "./KpiCard";

/**
 * 4 indicadores por linha (o conteúdo tem no máximo 1232 px: 5 cartões ficariam
 * demasiado estreitos); a classificação clínica ocupa a linha seguinte inteira.
 */
const GRID = "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4";
const FULL_ROW = "sm:col-span-2 xl:col-span-4";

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

  const { members, hemophilia, pendingPayments, confirmedRevenue } = summary;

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
      <ClinicalSeverityCard hemophilia={hemophilia} className={FULL_ROW} />
    </div>
  );
}

const SEVERITY_SEGMENTS = [
  { key: "severe", label: "Grave", filter: "SEVERE", color: "bg-brand-red" },
  { key: "moderate", label: "Moderada", filter: "MODERATE", color: "bg-warning" },
  { key: "mild", label: "Ligeira", filter: "MILD", color: "bg-brand-blue" },
  { key: "notIndicated", label: "Não indicada", filter: null, color: "bg-muted-foreground/30" },
] as const;

/**
 * Hemofílicos activos por classificação clínica (só contagens — RN-09).
 * Cada classificação abre a lista de associados já filtrada.
 */
function ClinicalSeverityCard({
  hemophilia,
  className,
}: {
  hemophilia: DashboardSummary["hemophilia"];
  className?: string;
}) {
  const { total } = hemophilia;
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-xs md:flex-row md:items-center md:gap-8",
        className,
      )}
    >
      <div className="flex shrink-0 items-center gap-3 md:w-64">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-red/10 text-brand-red">
          <HeartPulseIcon className="size-4.5" />
        </span>
        <div>
          <p className="text-sm font-medium text-muted-foreground">Hemofílicos activos</p>
          <p className="text-2xl font-bold tracking-tight tabular-nums">{total}</p>
        </div>
      </div>

      {total === 0 ? (
        <p className="text-sm text-muted-foreground">
          Ainda não há associados activos com Hemofilia A ou B. A classificação clínica é indicada na ficha do associado.
        </p>
      ) : (
        <div className="min-w-0 flex-1 space-y-2.5">
          <p className="text-xs font-medium text-muted-foreground">Classificação clínica</p>
          <div
            className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label={SEVERITY_SEGMENTS.map((s) => `${s.label}: ${hemophilia[s.key]}`).join(", ")}
          >
            {SEVERITY_SEGMENTS.filter((s) => hemophilia[s.key] > 0).map((s) => (
              <span key={s.key} className={s.color} style={{ width: `${(hemophilia[s.key] / total) * 100}%` }} />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
            {SEVERITY_SEGMENTS.map((s) => {
              const count = hemophilia[s.key];
              const content = (
                <>
                  <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", s.color)} />
                  <span className="text-muted-foreground">{s.label}</span>
                  <span className="font-semibold tabular-nums">{count}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">({formatPercent(count / total)})</span>
                </>
              );
              return (
                <li key={s.key}>
                  {s.filter && count > 0 ? (
                    <Link
                      href={`${ROUTES.members.list}?status=ACTIVE&severity=${s.filter}`}
                      className="inline-flex items-center gap-1.5 rounded-md hover:underline"
                    >
                      {content}
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1.5">{content}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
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
      <Skeleton className={cn("h-[118px] rounded-2xl md:h-[92px]", FULL_ROW)} />
    </div>
  );
}
