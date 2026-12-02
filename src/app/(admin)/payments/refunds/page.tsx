import { InboxIcon, XIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";

import { SectionError } from "@/components/feedback/SectionError";
import { PageHeader } from "@/components/layout/PageHeader";
import { Pagination } from "@/components/layout/Pagination";
import { ROUTES } from "@/constants/routes";
import { calendarDateLabel, methodLabel } from "@/features/payments/constants";
import { ListSkeleton, PaymentsSubNav } from "@/features/payments/components/PaymentsSection";
import { RefundActions } from "@/features/payments/components/RefundActions";
import { getPayments } from "@/features/payments/queries/get-payments";
import type { PaginatedPayments } from "@/features/payments/schemas/payment.schema";
import { formatKz, formatLongDate, formatMemberNumber, luandaToday } from "@/lib/format";
import { logger } from "@/lib/logger";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Reembolsos",
  description: "Compras de ingressos a reembolsar e reembolsadas (UC-16).",
};

const TABS = [
  { label: "A reembolsar", value: "TO_REFUND" },
  { label: "Reembolsados", value: "REFUNDED" },
] as const;

const filtersSchema = z.object({
  status: z.enum(["TO_REFUND", "REFUNDED"]).catch("TO_REFUND"),
  activityId: z.uuid().optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).optional().catch(undefined),
});
type Filters = z.infer<typeof filtersSchema>;

function href(filters: Partial<Filters>): string {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== "TO_REFUND") params.set("status", filters.status);
  if (filters.activityId) params.set("activityId", filters.activityId);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `${ROUTES.tickets.refunds}?${query}` : ROUTES.tickets.refunds;
}

/** UC-16 — Lista de reembolsos (ECR-26), geral ou por actividade. */
export default function RefundsPage({ searchParams }: PageProps<"/payments/refunds">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Reembolsos"
        description="Compras de ingressos de actividades canceladas. Registe o reembolso (valor total) ou, com a concordância do comprador, converta-o em donativo."
      />
      <PaymentsSubNav active="refunds" />
      <Suspense fallback={<ListSkeleton />}>
        <RefundsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function RefundsList({ searchParams }: Pick<PageProps<"/payments/refunds">, "searchParams">) {
  await connection();
  const params = await searchParams;
  const first = (key: string) => (Array.isArray(params[key]) ? params[key][0] : params[key]) || undefined;
  const filters = filtersSchema.parse({
    status: first("status"),
    activityId: first("activityId"),
    page: first("page"),
  });

  let result: PaginatedPayments;
  try {
    result = await getPayments(
      { status: filters.status, page: filters.page },
      { activityId: filters.activityId, order: "oldest" },
    );
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load refunds");
    return <SectionError title="Não foi possível carregar os reembolsos." />;
  }
  const activityTitle = filters.activityId
    ? (result.items.find((p) => p.activity?.id === filters.activityId)?.activity?.title ?? "Actividade")
    : null;
  const today = luandaToday();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={href({ status: tab.value, activityId: filters.activityId })}
            aria-current={filters.status === tab.value ? "page" : undefined}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm font-medium",
              filters.status === tab.value ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted",
            )}
          >
            {tab.label}
          </Link>
        ))}
        {activityTitle && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm">
            {activityTitle}
            <Link href={href({ status: filters.status })} aria-label="Limpar filtro da actividade">
              <XIcon className="size-3.5" />
            </Link>
          </span>
        )}
      </div>

      {result.items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
          <InboxIcon className="size-7 text-muted-foreground" />
          <p className="font-medium">
            {filters.status === "TO_REFUND" ? "Não há compras por reembolsar" : "Ainda não há reembolsos registados"}
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            <span className="font-semibold text-foreground">{result.total}</span> compra{result.total === 1 ? "" : "s"}
          </p>
          <ul className="space-y-3">
            {result.items.map((payment) => (
              <li
                key={payment.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-card p-4 shadow-xs"
              >
                <div className="min-w-0 space-y-1">
                  <Link href={ROUTES.payments.detail(payment.id)} className="font-semibold hover:underline">
                    {payment.payer.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {payment.payer.memberNumber !== null
                      ? `Associado nº ${formatMemberNumber(payment.payer.memberNumber)}`
                      : "Comprador externo"}
                    {payment.payer.phone && ` · ${payment.payer.phone}`}
                  </p>
                  <p className="text-sm">{payment.description}</p>
                  {payment.activity && (
                    <Link
                      href={href({ status: filters.status, activityId: payment.activity.id })}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Só esta actividade
                    </Link>
                  )}
                  {payment.status === "TO_REFUND" && payment.refundRequest && (
                    <p className="text-xs text-muted-foreground">
                      Desde {formatLongDate(payment.refundRequest.at)} — {payment.refundRequest.reason}
                    </p>
                  )}
                  {payment.refund && (
                    <p className="text-xs text-muted-foreground">
                      Reembolsado em {calendarDateLabel(payment.refund.date)} · {methodLabel(payment.refund.method)}
                      {payment.refund.reference && ` · ${payment.refund.reference}`} · {payment.refund.by}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <p className="text-lg font-bold tabular-nums">{formatKz(payment.total)}</p>
                  {payment.status === "TO_REFUND" && <RefundActions payment={payment} today={today} compact />}
                </div>
              </li>
            ))}
          </ul>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            hrefFor={(page) => href({ ...filters, page })}
          />
        </>
      )}
    </div>
  );
}
