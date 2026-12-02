import { CalendarDaysIcon, DownloadIcon, FileTextIcon, InboxIcon, MapPinIcon } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";

import { SectionError } from "@/components/feedback/SectionError";
import { ROUTES } from "@/constants/routes";
import { formatActivityDates, formatDateTime, formatKz, formatMemberNumber } from "@/lib/format";
import { logger } from "@/lib/logger";
import { formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { ACTIVITY_AUDIT_LABEL, ACTIVITY_CATEGORY_LABEL } from "../../constants";
import { getActivitySales, getFinancialSummary } from "../../queries/activities.queries";
import type { ActivityDetail, ActivitySales, FinancialSummary } from "../../schemas/activity.schema";
import { RichText } from "../../utils/rich-text";
import { ActivityStatusBadge } from "../ActivityStatusBadge";
import { ActivityVisual } from "../ActivityVisual";
import { ActivityActions } from "./ActivityActions";
import { InfoRow, Panel, PurchaseStateBadge, SoldProgress } from "./admin-ui";

export type ActivityTab = "data" | "sales" | "finance";

/** Cabeçalho do ECR-19: cartaz, estado, números e acções. */
export function ActivityHeader({ activity }: { activity: ActivityDetail }) {
  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="grid md:grid-cols-[220px_1fr]">
        <ActivityVisual activity={activity} className="aspect-[4/3] md:aspect-auto md:min-h-56" />
        <div className="space-y-4 p-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <ActivityStatusBadge activity={activity} />
              <span className="text-xs font-medium text-muted-foreground">{ACTIVITY_CATEGORY_LABEL[activity.category]}</span>
              {!activity.visibleInPortal && <span className="text-xs text-muted-foreground">· oculta no portal</span>}
            </div>
            <h1 className="text-2xl font-bold tracking-tight">{activity.title}</h1>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDaysIcon className="size-4" /> {formatActivityDates(activity.startsAt, activity.endsAt)}
              </span>
              {(activity.location || activity.city) && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPinIcon className="size-4" /> {[activity.location, activity.city].filter(Boolean).join(" — ")}
                </span>
              )}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-muted/50 p-3">
              <dt className="text-xs text-muted-foreground">Vendidos / lotação</dt>
              <dd className="mt-1">
                <SoldProgress sold={activity.ticketsSold} capacity={activity.capacity} />
              </dd>
            </div>
            <div className="rounded-xl bg-muted/50 p-3">
              <dt className="text-xs text-muted-foreground">Receita confirmada</dt>
              <dd className="mt-1 font-semibold tabular-nums">{formatKz(activity.confirmedRevenue)}</dd>
            </div>
            <div className="rounded-xl bg-muted/50 p-3">
              <dt className="text-xs text-muted-foreground">Compradores</dt>
              <dd className="mt-1 font-semibold tabular-nums">{activity.buyers}</dd>
            </div>
          </dl>
          <ActivityActions activity={activity} />
        </div>
      </div>
    </section>
  );
}

const TABS: Array<{ key: ActivityTab; label: string }> = [
  { key: "data", label: "Dados" },
  { key: "sales", label: "Ingressos vendidos" },
  { key: "finance", label: "Resumo financeiro" },
];

export function ActivityTabsNav({ activityId, active }: { activityId: string; active: ActivityTab }) {
  return (
    <nav aria-label="Separadores da actividade" className="flex flex-wrap gap-1 border-b pb-3">
      {TABS.map((tab) => (
        <Link
          key={tab.key}
          href={ROUTES.activities.detail(activityId, tab.key === "data" ? undefined : tab.key)}
          aria-current={tab.key === active ? "page" : undefined}
          scroll={false}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors",
            tab.key === active ? "bg-primary text-primary-foreground" : "text-foreground/70 hover:bg-muted",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

const dt = (iso: string | null) => (iso ? formatDateTime(iso) : "—");

/** Separador "Dados": campos, tipos de ingresso, cancelamento e histórico. */
export function ActivityDataTab({ activity }: { activity: ActivityDetail }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <div className="space-y-4">
        {activity.cancellation && (
          <div role="status" className="rounded-2xl border border-brand-red/25 bg-brand-red/5 p-4 text-sm">
            <p className="font-semibold text-brand-red">
              Cancelada em {formatDateTime(activity.cancellation.at)} por {activity.cancellation.by}
            </p>
            <p className="mt-1">{activity.cancellation.reason}</p>
            <Link href={`${ROUTES.tickets.refunds}?activityId=${activity.id}`} className="mt-2 inline-block font-semibold text-primary hover:underline">
              Ver reembolsos desta actividade
            </Link>
          </div>
        )}
        <Panel title="Descrição">
          {activity.description.trim() ? (
            <RichText text={activity.description} className="text-sm leading-relaxed" />
          ) : (
            <p className="text-sm text-muted-foreground">Sem descrição.</p>
          )}
        </Panel>
        <Panel title="Tipos de ingresso">
          {activity.ticketTypes.length === 0 ? (
            <p className="text-sm text-muted-foreground">Ainda não há tipos de ingresso.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="border-b text-left text-xs font-semibold text-muted-foreground">
                    <th className="py-2 pr-3">Tipo</th>
                    <th className="py-2 pr-3 text-right">Preço</th>
                    <th className="py-2 pr-3 text-right">Vendidos</th>
                    <th className="py-2 pr-3 text-right">Disponíveis</th>
                    <th className="py-2">Condições</th>
                  </tr>
                </thead>
                <tbody>
                  {activity.ticketTypes.map((type) => (
                    <tr key={type.id} className={cn("border-b last:border-b-0", !type.active && "text-muted-foreground")}>
                      <td className="py-2 pr-3 font-medium">
                        {type.name}
                        {!type.active && <span className="ml-1.5 text-xs font-normal">(desactivado)</span>}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">{type.price === 0 ? "Gratuito" : formatKz(type.price)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">
                        {type.sold}
                        {type.quantity !== null && <span className="text-muted-foreground"> / {type.quantity}</span>}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">{type.remaining ?? "Sem limite"}</td>
                      <td className="py-2 text-xs">
                        {[type.membersOnly && "Só associados", type.requiresDuesUpToDate && "Quotas em dia"]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
      <div className="space-y-4">
        <Panel title="Vendas">
          <dl className="space-y-2">
            <InfoRow label="Início das vendas">{dt(activity.salesStartAt)}</InfoRow>
            <InfoRow label="Fim das vendas">{dt(activity.salesEndAt)}</InfoRow>
            <InfoRow label="Máx. por compra">{activity.maxPerPurchase} ingressos</InfoRow>
            <InfoRow label="Lotação">{activity.capacity ?? "Sem limite"}</InfoRow>
            <InfoRow label="Publicada em">{dt(activity.publishedAt)}</InfoRow>
            <InfoRow label="Portal do associado">{activity.visibleInPortal ? "Visível" : "Oculta"}</InfoRow>
          </dl>
        </Panel>
        <Panel title="Histórico">
          {activity.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sem registos.</p>
          ) : (
            <ol className="space-y-3">
              {activity.history.map((entry) => (
                <li key={entry.id} className="border-l-2 border-primary/30 pl-3 text-sm">
                  <p className="font-medium">{ACTIVITY_AUDIT_LABEL[entry.action] ?? entry.action}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(entry.occurredAt)} · {entry.actorName}
                  </p>
                  {typeof entry.details?.reason === "string" && <p className="mt-0.5 text-xs">{entry.details.reason}</p>}
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </div>
  );
}

/** Separador "Ingressos vendidos" — lista de presenças informal (sem validação à entrada). */
export async function ActivitySalesTab({ activityId }: { activityId: string }) {
  await connection();
  let sales: ActivitySales;
  try {
    sales = await getActivitySales(activityId);
  } catch (err) {
    logger.error({ err: String(err), activityId }, "Failed to load activity sales");
    return <SectionError title="Não foi possível carregar os ingressos vendidos." />;
  }
  return (
    <Panel
      title={
        <span>
          {sales.issued} emitido{sales.issued === 1 ? "" : "s"}
          <span className="font-normal text-muted-foreground">
            {" "}
            · {sales.pending} reservado{sales.pending === 1 ? "" : "s"} / por confirmar
          </span>
        </span>
      }
      actions={
        <div className="flex gap-2">
          <a href={ROUTES.activities.salesExport(activityId, "csv")} className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium hover:bg-muted">
            <DownloadIcon className="size-4" /> CSV
          </a>
          <a
            href={ROUTES.activities.salesExport(activityId, "pdf")}
            target="_blank"
            rel="noopener"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium hover:bg-muted"
          >
            <FileTextIcon className="size-4" /> PDF
          </a>
        </div>
      }
    >
      {sales.rows.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <InboxIcon className="size-7 text-muted-foreground" />
          <p className="font-medium">Ainda não há compras</p>
        </div>
      ) : (
        <div className="-mx-5 overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-y bg-muted/60 text-left text-xs font-semibold text-muted-foreground">
                <th className="py-2.5 pr-3 pl-5">Comprador</th>
                <th className="py-2.5 pr-3">Ingressos</th>
                <th className="py-2.5 pr-3 text-right">Qtd.</th>
                <th className="py-2.5 pr-3 text-right">Total</th>
                <th className="py-2.5 pr-3">Estado</th>
                <th className="py-2.5 pr-5">Nº dos ingressos</th>
              </tr>
            </thead>
            <tbody>
              {sales.rows.map((row) => (
                <tr key={row.paymentId} className="border-b last:border-b-0 hover:bg-muted/40">
                  <td className="py-2.5 pr-3 pl-5">
                    {row.memberId ? (
                      <Link href={ROUTES.members.detail(row.memberId)} className="font-medium hover:underline">
                        {row.buyerName}
                      </Link>
                    ) : (
                      <span className="font-medium">{row.buyerName}</span>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {row.memberNumber !== null ? `Nº ${formatMemberNumber(row.memberNumber)}` : "Externo"}
                      {row.phone && ` · ${formatPhone(row.phone)}`}
                    </p>
                  </td>
                  <td className="py-2.5 pr-3">
                    <Link href={ROUTES.payments.detail(row.paymentId)} className="hover:underline">
                      {row.items}
                    </Link>
                    <p className="text-xs text-muted-foreground">{formatDateTime(row.submittedAt)}</p>
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">{row.quantity}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">{row.total === 0 ? "Gratuito" : formatKz(row.total)}</td>
                  <td className="py-2.5 pr-3">
                    <PurchaseStateBadge state={row.state} label={row.stateLabel} />
                  </td>
                  <td className="max-w-64 py-2.5 pr-5 font-mono text-xs">
                    {row.ticketNumbers.length > 0 ? row.ticketNumbers.join(", ") : "—"}
                    {row.receiptNumber && <p className="font-sans text-muted-foreground">Recibo {row.receiptNumber}</p>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

/** Separador "Resumo financeiro" (UC-16 critério 3). */
export async function ActivityFinanceTab({ activityId }: { activityId: string }) {
  await connection();
  let summary: FinancialSummary;
  try {
    summary = await getFinancialSummary(activityId);
  } catch (err) {
    logger.error({ err: String(err), activityId }, "Failed to load financial summary");
    return <SectionError title="Não foi possível carregar o resumo financeiro." />;
  }
  const rows = [...summary.rows, summary.totals];
  const { totals } = summary;
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Pendente" value={totals.pendingAmount} />
        <Stat label="Confirmado" value={totals.confirmedAmount} tone="success" />
        <Stat label="A reembolsar" value={totals.toRefundAmount} tone="warning" />
        <Stat label="Reembolsado" value={totals.refundedAmount} />
        <Stat label="Donativo" value={totals.donationAmount} tone="info" />
      </dl>
      {totals.toRefundAmount > 0 && (
        <p className="rounded-xl border border-warning/30 bg-warning/5 p-3 text-sm">
          Há {formatKz(totals.toRefundAmount)} por reembolsar.{" "}
          <Link href={`${ROUTES.tickets.refunds}?activityId=${activityId}`} className="font-semibold text-primary hover:underline">
            Abrir a lista de reembolsos
          </Link>
        </p>
      )}
      <Panel title="Por tipo de ingresso">
        <div className="-mx-5 overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-y bg-muted/60 text-right text-xs font-semibold text-muted-foreground">
                <th className="py-2.5 pr-3 pl-5 text-left">Tipo</th>
                <th className="py-2.5 pr-3">Qtd. pendente</th>
                <th className="py-2.5 pr-3">Valor pendente</th>
                <th className="py-2.5 pr-3">Qtd. confirmada</th>
                <th className="py-2.5 pr-3">Valor confirmado</th>
                <th className="py-2.5 pr-3">A reembolsar</th>
                <th className="py-2.5 pr-3">Reembolsado</th>
                <th className="py-2.5 pr-5">Donativo</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr
                  key={`${row.ticketTypeName}-${index}`}
                  className={cn("border-b text-right tabular-nums last:border-b-0", index === rows.length - 1 && "bg-muted/40 font-semibold")}
                >
                  <td className="py-2.5 pr-3 pl-5 text-left">{row.ticketTypeName}</td>
                  <td className="py-2.5 pr-3">{row.pendingQuantity}</td>
                  <td className="py-2.5 pr-3">{formatKz(row.pendingAmount)}</td>
                  <td className="py-2.5 pr-3">{row.confirmedQuantity}</td>
                  <td className="py-2.5 pr-3">{formatKz(row.confirmedAmount)}</td>
                  <td className="py-2.5 pr-3">{formatKz(row.toRefundAmount)}</td>
                  <td className="py-2.5 pr-3">{formatKz(row.refundedAmount)}</td>
                  <td className="py-2.5 pr-5">{formatKz(row.donationAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: "success" | "warning" | "info" }) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-xs">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "mt-1 text-lg font-bold tabular-nums",
          tone === "success" && "text-success",
          tone === "warning" && value > 0 && "text-warning",
          tone === "info" && "text-primary",
        )}
      >
        {formatKz(value)}
      </dd>
    </div>
  );
}
