import { ArrowLeftIcon, CircleAlertIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { quoteMyPayment } from "@/features/payments/actions/portal-actions";
import { defaultSelection } from "@/features/payments/utils/payment-display";
import { PortalPayForm, type ResubmitDefaults } from "@/features/payments/components/PortalPayForm";
import { getMyBilling } from "@/features/payments/queries/get-payments";
import { paymentSchema, type BillingOverview, type PaymentSelection } from "@/features/payments/schemas/payment.schema";
import { apiGet } from "@/lib/api/client";
import { luandaToday } from "@/lib/format";
import { logger } from "@/lib/logger";
import { getPortalMemberId, isUuid, portalHeaders } from "@/lib/portal-session";

export const metadata: Metadata = { title: "Pagar quotas" };

/** UC-09 — Pagar quotas (ECR-11). */
export default function PayPage({ searchParams }: PageProps<"/portal/payments/new">) {
  return (
    <div className="space-y-4">
      <Link
        href={ROUTES.portal.payments}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> Os meus pagamentos
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">Pagar quotas</h1>
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <PayLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PayLoader({ searchParams }: Pick<PageProps<"/portal/payments/new">, "searchParams">) {
  await connection();
  const memberId = await getPortalMemberId();
  if (!memberId) redirect(ROUTES.portal.signIn);

  let billing: BillingOverview;
  try {
    billing = await getMyBilling();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load portal billing");
    return <SectionError title="Não foi possível carregar a sua situação de quotas." />;
  }
  if (!billing.canPay || billing.pendingPayments.length > 0) {
    return (
      <p role="alert" className="flex gap-2 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm">
        <CircleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" />
        {billing.cannotPayReason ?? "Tem um pagamento a aguardar confirmação. Aguarde a confirmação ou cancele-o."}
      </p>
    );
  }

  const resubmitId = (await searchParams).resubmit;
  const resubmit = typeof resubmitId === "string" && isUuid(resubmitId) ? await loadResubmit(memberId, resubmitId) : null;
  const selection = resubmit?.selection ?? defaultSelection(billing);
  const quote = await quoteMyPayment(selection);
  return (
    <PortalPayForm
      billing={billing}
      initialSelection={selection}
      initialQuote={quote.data ?? null}
      today={luandaToday()}
      minDate={luandaToday(-90)}
      resubmit={resubmit}
    />
  );
}

/** UC-09 A2 — "Submeter novamente": dados do pagamento rejeitado. */
async function loadResubmit(memberId: string, paymentId: string): Promise<ResubmitDefaults | null> {
  try {
    const payment = await apiGet(`/portal/payments/${paymentId}`, paymentSchema, {}, await portalHeaders(memberId));
    if (payment.status !== "REJECTED") return null;
    const months = payment.lines.filter((l) => l.type === "MONTHLY_DUE").length;
    const periodicity: PaymentSelection["periodicity"] =
      months === 0
        ? null
        : (payment.periodicity ?? ({ 1: "MONTHLY", 3: "QUARTERLY", 6: "SEMIANNUAL", 12: "ANNUAL" } as const)[months] ?? "MONTHLY");
    return {
      paymentId,
      selection: {
        includeJoiningFee: payment.lineTypes.includes("JOINING_FEE"),
        periodicity: periodicity === "CUSTOM" ? "MONTHLY" : periodicity,
        customMonths: null,
      },
      method: !payment.method || payment.method === "CASH" ? "BANK_TRANSFER" : payment.method,
      reference: payment.reference ?? "",
      notes: payment.notes ?? "",
    };
  } catch {
    return null;
  }
}
