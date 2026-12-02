import { luandaDayKey } from "@/lib/format";
import type { BillingOverview, Payment, PaymentLineType, PaymentSelection } from "../schemas/payment.schema";

export interface PaymentDayGroup {
  dayKey: string;
  /** ISO de um dos pagamentos do dia — para formatar o título do grupo. */
  sampleIso: string;
  payments: Payment[];
}

/** Agrupa (mantendo a ordem) por dia de submissão em Luanda. */
export function groupPaymentsByDay(payments: readonly Payment[]): PaymentDayGroup[] {
  const groups: PaymentDayGroup[] = [];
  for (const payment of payments) {
    const dayKey = luandaDayKey(payment.submittedAt);
    const current = groups.at(-1);
    if (current?.dayKey === dayKey) {
      current.payments.push(payment);
    } else {
      groups.push({ dayKey, sampleIso: payment.submittedAt, payments: [payment] });
    }
  }
  return groups;
}

/** "Quotas", "Jóia + Quotas", "Ingressos"… */
export function paymentTypeLabel(lineTypes: readonly PaymentLineType[]): string {
  const labels: string[] = [];
  if (lineTypes.includes("JOINING_FEE")) labels.push("Jóia");
  if (lineTypes.includes("MONTHLY_DUE")) labels.push("Quotas");
  if (lineTypes.includes("TICKET")) labels.push("Ingressos");
  return labels.join(" + ");
}

const AVATAR_TONES = [
  "bg-brand-blue text-white",
  "bg-brand-wine text-white",
  "bg-brand-red text-white",
  "bg-[#5a3fa3] text-white",
  "bg-[#0e7c86] text-white",
] as const;

/** Cor estável por nome (o mesmo pagador tem sempre a mesma cor). */
export function avatarTone(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

/** Selecção inicial: jóia se estiver por pagar + 1 mês (se houver meses em aberto). */
export function defaultSelection(billing: BillingOverview): PaymentSelection {
  return {
    includeJoiningFee: billing.dues.joiningFee === "DUE",
    periodicity: billing.nextOpenMonth ? "MONTHLY" : null,
    customMonths: null,
  };
}
