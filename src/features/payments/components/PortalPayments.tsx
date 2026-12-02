import { CircleAlertIcon, ClockIcon, RotateCcwIcon, TicketIcon, WalletIcon } from "lucide-react";
import Link from "next/link";

import { CONTROL_CLASS } from "@/components/forms/FormField";
import { ROUTES } from "@/constants/routes";
import { formatDateTime, formatKz, formatLongDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  calendarDateLabel,
  monthLabel,
  methodLabel,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  PAYMENT_TYPE_FILTER_LABEL,
  REJECTION_REASON_LABEL,
} from "../constants";
import type { BillingOverview, Payment, PaymentLineType, PaymentStatus } from "../schemas/payment.schema";
import { CancelMyPaymentButton } from "./CancelMyPaymentButton";
import { PaymentStatusBadge } from "./PaymentStatusBadge";
import { ReceiptActions } from "./ReceiptActions";

/** ECR-09 (resumo) — situação das quotas do associado. */
export function MyDuesSummary({ billing }: { billing: BillingOverview }) {
  const { dues } = billing;
  const canSubmit = billing.canPay && billing.pendingPayments.length === 0;
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-xs">
      <div>
        <p className="text-sm text-muted-foreground">Olá,</p>
        <h1 className="text-xl font-bold">{billing.payer.fullName}</h1>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <Stat label="Situação">
          {dues.isUpToDate ? (
            <span className="text-success">Em dia</span>
          ) : (
            <span className="text-brand-red">Em atraso · {dues.overdueMonths} mês(es)</span>
          )}
        </Stat>
        <Stat label="Jóia">{{ PAID: "Paga", PENDING: "Pendente", DUE: "Por pagar" }[dues.joiningFee]}</Stat>
        <Stat label="Quotas pagas até">{monthLabel(dues.paidThrough)}</Stat>
        <Stat label="Quota mensal">{formatKz(billing.monthlyDueAmount)}</Stat>
      </dl>
      {dues.pendingMonths > 0 && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <ClockIcon className="size-4 text-warning" /> {dues.pendingMonths} mês(es) a aguardar confirmação da LADHA.
        </p>
      )}
      {canSubmit ? (
        <Link
          href={ROUTES.portal.pay}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/85 sm:w-auto sm:px-6"
        >
          <WalletIcon className="size-4" /> Pagar quotas
        </Link>
      ) : (
        <p className="flex gap-2 rounded-xl bg-muted/60 p-3 text-sm">
          <CircleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" />
          {billing.cannotPayReason ??
            `Tem um pagamento a aguardar confirmação desde ${formatLongDate(billing.pendingPayments[0].submittedAt)}. Aguarde a confirmação ou cancele-o.`}
        </p>
      )}
    </section>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-muted/50 p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-semibold">{children}</dd>
    </div>
  );
}

interface MyFilters {
  year?: number;
  type?: PaymentLineType;
  status?: PaymentStatus;
}

/** ECR-14 — filtros (formulário GET: funciona sem JavaScript). */
export function MyPaymentsFilters({ filters, years }: { filters: MyFilters; years: number[] }) {
  return (
    <form className="grid grid-cols-3 gap-2" method="get">
      <select name="year" defaultValue={filters.year ?? ""} className={CONTROL_CLASS} aria-label="Ano">
        <option value="">Ano</option>
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
      <select name="type" defaultValue={filters.type ?? ""} className={CONTROL_CLASS} aria-label="Tipo">
        <option value="">Tipo</option>
        {(Object.keys(PAYMENT_TYPE_FILTER_LABEL) as PaymentLineType[]).map((type) => (
          <option key={type} value={type}>
            {PAYMENT_TYPE_FILTER_LABEL[type]}
          </option>
        ))}
      </select>
      <select name="status" defaultValue={filters.status ?? ""} className={CONTROL_CLASS} aria-label="Estado">
        <option value="">Estado</option>
        {(["PENDING", "CONFIRMED", "REJECTED", "CANCELLED", "VOIDED"] as PaymentStatus[]).map((status) => (
          <option key={status} value={status}>
            {PAYMENT_STATUS_LABEL[status]}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className="col-span-3 h-9 rounded-full border text-sm font-medium hover:bg-muted sm:col-span-1 sm:col-start-3"
      >
        Filtrar
      </button>
    </form>
  );
}

/** ECR-14 — "Os meus pagamentos": cartões (lêem-se bem no telemóvel). */
export function MyPaymentsList({ payments }: { payments: Payment[] }) {
  return (
    <ul className="space-y-3">
      {payments.map((payment) => (
        <li key={payment.id} className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">{payment.description}</p>
              <p className="text-xs text-muted-foreground">
                {payment.paidAt
                  ? `${methodLabel(payment.method)} · pago em ${calendarDateLabel(payment.paidAt)}`
                  : payment.total === 0
                    ? "Gratuito"
                    : "Ainda sem pagamento"}
                {payment.reference && ` · ${payment.reference}`}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p
                className={cn(
                  "font-bold tabular-nums",
                  ["REJECTED", "CANCELLED", "VOIDED"].includes(payment.status) && "text-muted-foreground line-through",
                )}
              >
                {formatKz(payment.total)}
              </p>
              <PaymentStatusBadge
                            status={payment.status}
                            awaitingProof={payment.awaitingProof}
                            donation={payment.donation !== null}
                          />
            </div>
          </div>
          <PaymentFooter payment={payment} />
        </li>
      ))}
    </ul>
  );
}

function PaymentFooter({ payment }: { payment: Payment }) {
  switch (payment.status) {
    case "PENDING":
      if (payment.awaitingProof) {
        return (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <ClockIcon className="size-4 text-warning" /> Reserva à espera do comprovativo
              {payment.reservationExpiresAt && ` — expira a ${formatDateTime(payment.reservationExpiresAt)}`}.
            </p>
            <div className="flex gap-2">
              <Link
                href={ROUTES.portal.payReservation(payment.id)}
                className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
              >
                Submeter comprovativo
              </Link>
              <CancelMyPaymentButton
                paymentId={payment.id}
                confirmMessage="Cancelar esta reserva? Os lugares ficam livres."
                successMessage="Reserva cancelada."
              />
            </div>
          </div>
        );
      }
      return (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <ClockIcon className="size-4 text-warning" /> Aguarda confirmação — o recibo fica disponível depois.
          </p>
          {payment.origin === "MEMBER" && <CancelMyPaymentButton paymentId={payment.id} />}
        </div>
      );
    case "REJECTED":
      return (
        <div className="space-y-2 border-t pt-3 text-sm">
          {payment.rejection && (
            <p>
              <span className="font-semibold text-brand-red">{REJECTION_REASON_LABEL[payment.rejection.reason]}:</span>{" "}
              {payment.rejection.details}
            </p>
          )}
          <Link
            href={ROUTES.portal.resubmit(payment.id)}
            className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
          >
            <RotateCcwIcon className="size-4" /> Submeter novamente
          </Link>
        </div>
      );
    case "CONFIRMED":
    case "VOIDED":
    case "REFUNDED":
    case "TO_REFUND":
      return payment.receipt || payment.tickets.some((t) => t.status === "ISSUED") ? (
        <div className="space-y-2 border-t pt-3">
          {payment.receipt && (
            <>
              <p className={cn("text-sm font-semibold", payment.receipt.status !== "VALID" && "text-brand-red")}>
                Recibo {payment.receipt.number}
                {payment.receipt.status === "VOIDED" && " — ANULADO"}
                {payment.receipt.status === "REFUNDED" && " — REEMBOLSADO"}
              </p>
              <ReceiptActions pdfUrl={ROUTES.portal.receiptPdf(payment.receipt.id)} compact />
            </>
          )}
          {payment.tickets.some((t) => t.status === "ISSUED") && (
            <Link
              href={ROUTES.portal.tickets}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <TicketIcon className="size-4" /> Ver os meus ingressos
            </Link>
          )}
        </div>
      ) : null;
    default:
      return null;
  }
}
