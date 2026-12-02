import { CalendarDaysIcon, ClockIcon, MapPinIcon, TicketIcon } from "lucide-react";
import Link from "next/link";

import { ROUTES } from "@/constants/routes";
import { CancelMyPaymentButton } from "@/features/payments/components/CancelMyPaymentButton";
import { ReceiptActions } from "@/features/payments/components/ReceiptActions";
import { TicketActions } from "@/features/payments/components/TicketActions";
import { formatActivityDates, formatDateTime, formatKz } from "@/lib/format";
import { cn } from "@/lib/utils";
import { TICKET_PURCHASE_STATE_TONE } from "../../constants";
import type { MyTicketsGroup, TicketPurchaseState } from "../../schemas/activity.schema";

const TONE_CLASS: Record<(typeof TICKET_PURCHASE_STATE_TONE)[TicketPurchaseState], string> = {
  success: "bg-success/10 text-success ring-success/20",
  warning: "bg-warning/10 text-warning ring-warning/25",
  info: "bg-primary/10 text-primary ring-primary/20",
  danger: "bg-brand-red/10 text-brand-red ring-brand-red/20",
  muted: "bg-muted text-muted-foreground ring-border",
};

/** ECR-24 — "Os meus ingressos", agrupados por actividade (cartões para telemóvel). */
export function MyTicketsList({ groups }: { groups: MyTicketsGroup[] }) {
  return (
    <div className="space-y-6">
      {groups.map(({ activity, purchases }) => (
        <section key={activity.id} className="space-y-3">
          <div>
            <Link href={ROUTES.portal.activity(activity.id)} className="text-lg font-bold hover:text-primary">
              {activity.title}
            </Link>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarDaysIcon className="size-4" /> {formatActivityDates(activity.startsAt, activity.endsAt)}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPinIcon className="size-4" /> {[activity.location, activity.city].filter(Boolean).join(", ")}
              </span>
            </p>
            {activity.status === "CANCELLED" && (
              <p className="mt-1 text-sm font-semibold text-brand-red">Actividade cancelada.</p>
            )}
          </div>
          <ul className="space-y-3">
            {purchases.map(({ payment, state, stateLabel }) => {
              const issued = payment.tickets.filter((ticket) => ticket.status === "ISSUED");
              return (
                <li key={payment.id} className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="font-semibold">
                        {payment.lines
                          .map((line) => `${line.quantity ?? 1}× ${line.ticketTypeName ?? line.description}`)
                          .join(", ")}
                      </p>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
                          TONE_CLASS[TICKET_PURCHASE_STATE_TONE[state]],
                        )}
                      >
                        <span aria-hidden className="size-1.5 rounded-full bg-current" />
                        {stateLabel}
                      </span>
                    </div>
                    <p className="shrink-0 font-bold tabular-nums">
                      {payment.total === 0 ? "Gratuito" : formatKz(payment.total)}
                    </p>
                  </div>

                  {payment.tickets.length > 0 && (
                    <ul className="flex flex-wrap gap-1.5">
                      {payment.tickets.map((ticket) => (
                        <li
                          key={ticket.id}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 font-mono text-xs",
                            ticket.status !== "ISSUED" && "line-through opacity-70",
                          )}
                          title={ticket.ticketTypeName}
                        >
                          <TicketIcon className="size-3.5" /> {ticket.number}
                        </li>
                      ))}
                    </ul>
                  )}

                  <PurchaseActions
                    paymentId={payment.id}
                    state={state}
                    expiresAt={payment.reservationExpiresAt}
                    hasIssued={issued.length > 0}
                    receipt={payment.receipt}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function PurchaseActions({
  paymentId,
  state,
  expiresAt,
  hasIssued,
  receipt,
}: {
  paymentId: string;
  state: TicketPurchaseState;
  expiresAt: string | null;
  hasIssued: boolean;
  receipt: { id: string; number: string; status: string } | null;
}) {
  const cancel = (
    <CancelMyPaymentButton
      paymentId={paymentId}
      confirmMessage="Cancelar esta reserva? Os lugares ficam livres para outras pessoas."
      successMessage="Reserva cancelada."
      label="Cancelar reserva"
    />
  );
  if (state === "AWAITING_PROOF") {
    return (
      <div className="space-y-2 border-t pt-3">
        {expiresAt && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <ClockIcon className="size-4 text-warning" /> A sua reserva expira a {formatDateTime(expiresAt)}.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Link
            href={ROUTES.portal.payReservation(paymentId)}
            className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/85"
          >
            Submeter comprovativo
          </Link>
          {cancel}
        </div>
      </div>
    );
  }
  if (state === "AWAITING_CONFIRMATION") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <ClockIcon className="size-4 text-primary" /> Os ingressos ficam disponíveis depois da confirmação.
        </p>
        {cancel}
      </div>
    );
  }
  if (!hasIssued && !receipt) return null;
  return (
    <div className="space-y-2 border-t pt-3">
      {hasIssued && <TicketActions pdfUrl={ROUTES.portal.ticketsPdf(paymentId)} compact />}
      {receipt && (
        <div className="space-y-1">
          <p className={cn("text-sm font-semibold", receipt.status !== "VALID" && "text-brand-red")}>
            Recibo {receipt.number}
            {receipt.status === "VOIDED" && " — ANULADO"}
            {receipt.status === "REFUNDED" && " — REEMBOLSADO"}
          </p>
          <ReceiptActions pdfUrl={ROUTES.portal.receiptPdf(receipt.id)} compact />
        </div>
      )}
    </div>
  );
}
