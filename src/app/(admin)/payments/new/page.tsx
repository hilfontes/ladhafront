import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";

import { SectionError } from "@/components/feedback/SectionError";
import { PageHeader } from "@/components/layout/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { quotePayment } from "@/features/payments/actions/payment-actions";
import { defaultSelection } from "@/features/payments/utils/payment-display";
import { MemberPicker } from "@/features/payments/components/MemberPicker";
import { RegisterPaymentForm } from "@/features/payments/components/RegisterPaymentForm";
import { monthLabel } from "@/features/payments/constants";
import { getBillingOverview } from "@/features/payments/queries/get-payments";
import type { BillingOverview } from "@/features/payments/schemas/payment.schema";
import { formatMemberNumber, luandaToday } from "@/lib/format";
import { logger } from "@/lib/logger";

export const metadata: Metadata = {
  title: "Registar pagamento",
  description: "Lançamento de pagamentos de jóia e quotas pela administração (UC-08).",
};

/** UC-08 — Registar Pagamento (ECR-10). */
export default function RegisterPaymentPage({ searchParams }: PageProps<"/payments/new">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Registar pagamento"
        description="Jóia e quotas recebidas na sede ou por transferência. O pagamento fica sempre sujeito a confirmação (RN-01)."
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <RegisterLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function RegisterLoader({ searchParams }: Pick<PageProps<"/payments/new">, "searchParams">) {
  await connection();
  const raw = (await searchParams).memberId;
  const memberId = typeof raw === "string" && z.uuid().safeParse(raw).success ? raw : null;
  if (!memberId) return <MemberPicker />;

  let billing: BillingOverview;
  try {
    billing = await getBillingOverview(memberId);
  } catch (err) {
    logger.error({ err: String(err), memberId }, "Failed to load billing overview");
    return (
      <div className="space-y-4">
        <SectionError title="Não foi possível carregar a situação do associado." />
        <MemberPicker />
      </div>
    );
  }
  const initial = await quotePayment({ ...defaultSelection(billing), memberId });
  const { payer, dues } = billing;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-xs">
        <div>
          <p className="font-mono text-xs text-muted-foreground">Nº {formatMemberNumber(payer.memberNumber)}</p>
          <Link href={ROUTES.members.detail(payer.id, "dues")} className="text-lg font-bold hover:underline">
            {payer.fullName}
          </Link>
          <p className="text-sm text-muted-foreground">
            {dues.isUpToDate ? "Em dia" : `Em atraso · ${dues.overdueMonths} mês(es)`} · Quotas pagas até{" "}
            {monthLabel(dues.paidThrough)} · Jóia {{ PAID: "paga", PENDING: "pendente", DUE: "por pagar" }[dues.joiningFee]}
            {dues.pendingMonths > 0 && ` · ${dues.pendingMonths} mês(es) por confirmar`}
          </p>
        </div>
        <Link
          href={ROUTES.payments.new}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" /> Escolher outro associado
        </Link>
      </div>
      <RegisterPaymentForm
        billing={billing}
        initialQuote={initial.data ?? null}
        today={luandaToday()}
      />
    </div>
  );
}
