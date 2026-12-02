import type {
  PaymentLineType,
  PaymentMethod,
  PaymentOrigin,
  PaymentPeriodicity,
  PaymentStatus,
  ReceiptStatus,
  RejectionReason,
  TicketStatus,
} from "./schemas/payment.schema";

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDING: "Por confirmar",
  CONFIRMED: "Confirmado",
  REJECTED: "Rejeitado",
  CANCELLED: "Cancelado",
  EXPIRED: "Expirado",
  VOIDED: "Anulado",
  TO_REFUND: "A reembolsar",
  REFUNDED: "Reembolsado",
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  BANK_TRANSFER: "Transferência",
  BANK_DEPOSIT: "Depósito",
  MULTICAIXA_EXPRESS: "Multicaixa Express",
  POS: "TPA",
  CASH: "Numerário",
};

export const PAYMENT_TYPE_FILTER_LABEL: Record<PaymentLineType, string> = {
  JOINING_FEE: "Jóia",
  MONTHLY_DUE: "Quotas",
  TICKET: "Ingressos",
};

export const PAYMENT_ORIGIN_LABEL: Record<PaymentOrigin, string> = {
  ADMIN: "Administração",
  MEMBER: "Associado",
};

export const PERIODICITY_LABEL: Record<PaymentPeriodicity, string> = {
  MONTHLY: "Mensal",
  QUARTERLY: "Trimestral",
  SEMIANNUAL: "Semestral",
  ANNUAL: "Anual",
  CUSTOM: "Personalizado",
};

export const REJECTION_REASON_LABEL: Record<RejectionReason, string> = {
  ILLEGIBLE_PROOF: "Comprovativo ilegível",
  NOT_IN_STATEMENT: "Pagamento não encontrado no extracto",
  AMOUNT_MISMATCH: "Valor recebido diferente",
  DUPLICATE_PROOF: "Comprovativo duplicado",
  OTHER: "Outro",
};

export const RECEIPT_STATUS_LABEL: Record<ReceiptStatus, string> = {
  VALID: "Válido",
  VOIDED: "Anulado",
  REFUNDED: "Reembolsado",
};

/** Método, ou o motivo de ainda não haver (reserva sem comprovativo / gratuito). */
export function methodLabel(method: PaymentMethod | null): string {
  return method ? PAYMENT_METHOD_LABEL[method] : "—";
}

/** Métodos que exigem a conta da LADHA onde o valor entrou (UC-08). */
export const BANK_METHODS: readonly PaymentMethod[] = ["BANK_TRANSFER", "BANK_DEPOSIT"];

/** Separadores de estado (pílulas por cima da tabela). */
export const PAYMENT_STATUS_TABS: ReadonlyArray<{ label: string; value: PaymentStatus | undefined }> = [
  { label: "Todos", value: undefined },
  { label: "Por confirmar", value: "PENDING" },
  { label: "Confirmados", value: "CONFIRMED" },
  { label: "Rejeitados", value: "REJECTED" },
  { label: "Anulados", value: "VOIDED" },
  { label: "A reembolsar", value: "TO_REFUND" },
];

/** Nomes das acções da auditoria (histórico do pagamento). */
export const PAYMENT_AUDIT_LABEL: Record<string, string> = {
  PAYMENT_REGISTERED: "Pagamento registado",
  PAYMENT_SUBMITTED: "Submetido pelo associado",
  PAYMENT_CONFIRMED: "Pagamento confirmado",
  PAYMENT_REJECTED: "Pagamento rejeitado",
  PAYMENT_CANCELLED: "Cancelado pelo associado",
  PAYMENT_VOIDED: "Pagamento anulado",
  PAYMENT_EXPIRED: "Reserva expirada",
  PAYMENT_REFUND_REQUESTED: "Passou à lista de reembolsos",
  PAYMENT_REFUNDED: "Reembolso registado",
  PAYMENT_CONVERTED_TO_DONATION: "Convertido em donativo",
  TICKETS_SOLD: "Venda de ingressos registada",
  TICKETS_RESERVED: "Ingressos reservados no portal",
  TICKETS_REQUESTED: "Ingressos gratuitos pedidos no portal",
  TICKETS_ISSUED: "Ingressos emitidos",
  TICKETS_DOWNLOADED: "Ingressos descarregados",
};

export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = {
  ISSUED: "Emitido",
  VOIDED: "Anulado",
  REFUNDED: "Reembolsado",
};

/** Nº de pagamentos mostrados no dashboard. */
export const DASHBOARD_PAYMENTS_LIMIT = 12;
export const PAYMENTS_PAGE_SIZE = 20;
export const MAX_PROOF_BYTES = 5 * 1024 * 1024;

const MONTHS_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/** "2026-03" → "Mar/2026" */
export function monthLabel(yearMonth: string | null): string {
  if (!yearMonth) return "—";
  const [year, month] = yearMonth.split("-").map(Number);
  return `${MONTHS_PT[month - 1]}/${year}`;
}

/** "2026-11-18" → "18/11/2026" */
export function calendarDateLabel(date: string | null): string {
  if (!date) return "—";
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}
