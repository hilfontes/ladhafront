import { cn } from "@/lib/utils";
import { PAYMENT_STATUS_LABEL } from "../constants";
import type { PaymentStatus } from "../schemas/payment.schema";

const STATUS_TONE: Record<PaymentStatus, string> = {
  PENDING: "bg-warning/10 text-warning ring-warning/25",
  CONFIRMED: "bg-success/10 text-success ring-success/20",
  REJECTED: "bg-brand-red/10 text-brand-red ring-brand-red/20",
  CANCELLED: "bg-muted text-muted-foreground ring-border",
  EXPIRED: "bg-muted text-muted-foreground ring-border",
  VOIDED: "bg-brand-red/10 text-brand-red ring-brand-red/20",
  TO_REFUND: "bg-brand-wine/10 text-brand-wine ring-brand-wine/20",
  REFUNDED: "bg-brand-wine/10 text-brand-wine ring-brand-wine/20",
};

interface PaymentStatusBadgeProps {
  status: PaymentStatus;
  /** UC-15 — reserva à espera do comprovativo (mostra "Reservado"). */
  awaitingProof?: boolean;
  /** UC-16 — confirmado e convertido em donativo. */
  donation?: boolean;
  className?: string;
}

export function PaymentStatusBadge({ status, awaitingProof, donation, className }: PaymentStatusBadgeProps) {
  const label = awaitingProof
    ? "Reservado — aguarda comprovativo"
    : donation && status === "CONFIRMED"
      ? "Confirmado · donativo"
      : PAYMENT_STATUS_LABEL[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset",
        awaitingProof ? "bg-muted text-foreground/70 ring-border" : STATUS_TONE[status],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
