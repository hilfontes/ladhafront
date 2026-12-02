import { z } from "zod";

export const paymentStatusSchema = z.enum([
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "CANCELLED",
  "EXPIRED",
  "VOIDED",
  "TO_REFUND",
  "REFUNDED",
]);
export const paymentLineTypeSchema = z.enum(["JOINING_FEE", "MONTHLY_DUE", "TICKET"]);
export const paymentMethodSchema = z.enum(["BANK_TRANSFER", "BANK_DEPOSIT", "MULTICAIXA_EXPRESS", "POS", "CASH"]);
export const paymentOriginSchema = z.enum(["ADMIN", "MEMBER"]);
export const paymentPeriodicitySchema = z.enum(["MONTHLY", "QUARTERLY", "SEMIANNUAL", "ANNUAL", "CUSTOM"]);
export const rejectionReasonSchema = z.enum([
  "ILLEGIBLE_PROOF",
  "NOT_IN_STATEMENT",
  "AMOUNT_MISMATCH",
  "DUPLICATE_PROOF",
  "OTHER",
]);
export const receiptStatusSchema = z.enum(["VALID", "VOIDED", "REFUNDED"]);
export const ticketStatusSchema = z.enum(["ISSUED", "VOIDED", "REFUNDED"]);

const calendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const payerSchema = z.object({
  memberId: z.string().nullable(),
  memberNumber: z.number().int().nullable(),
  name: z.string(),
  phone: z.string().nullable(),
  /** Comprador externo (UC-14). */
  email: z.string().nullable(),
});
export const lineSchema = z.object({
  type: paymentLineTypeSchema,
  description: z.string(),
  amount: z.number(),
  period: z.string().optional(),
  activityId: z.string().optional(),
  ticketTypeId: z.string().optional(),
  ticketTypeName: z.string().optional(),
  quantity: z.number().int().optional(),
  unitPrice: z.number().optional(),
});

/** Contrato de PaymentResponseDto. */
export const paymentSchema = z.object({
  id: z.string(),
  payer: payerSchema,
  description: z.string(),
  lineTypes: z.array(paymentLineTypeSchema),
  lines: z.array(lineSchema),
  subtotal: z.number(),
  discount: z.number(),
  total: z.number(),
  periodicity: paymentPeriodicitySchema.nullable(),
  /** Nulo numa reserva sem comprovativo ou num pedido gratuito (UC-15). */
  method: paymentMethodSchema.nullable(),
  reference: z.string().nullable(),
  destinationAccountId: z.string().nullable(),
  origin: paymentOriginSchema,
  status: paymentStatusSchema,
  /** Data de calendário (AAAA-MM-DD); nula enquanto não há pagamento. */
  paidAt: calendarDate.nullable(),
  submittedAt: z.iso.datetime(),
  registeredBy: z.string(),
  confirmedAt: z.iso.datetime().nullable(),
  confirmedBy: z.string().nullable(),
  rejection: z
    .object({ at: z.iso.datetime(), by: z.string(), reason: rejectionReasonSchema, details: z.string() })
    .nullable(),
  cancelledAt: z.iso.datetime().nullable(),
  voiding: z.object({ at: z.iso.datetime(), by: z.string(), reason: z.string() }).nullable(),
  receiptNumber: z.string().nullable(),
  receipt: z.object({ id: z.string(), number: z.string(), status: receiptStatusSchema }).nullable(),
  hasProof: z.boolean(),
  notes: z.string().nullable(),
  possibleDuplicate: z.boolean(),
  resubmissionOfId: z.string().nullable(),
  activity: z.object({ id: z.string(), title: z.string() }).nullable(),
  tickets: z.array(
    z.object({
      id: z.string(),
      number: z.string(),
      ticketTypeId: z.string(),
      ticketTypeName: z.string(),
      price: z.number(),
      status: ticketStatusSchema,
    }),
  ),
  awaitingProof: z.boolean(),
  reservationExpiresAt: z.iso.datetime().nullable(),
  expiredAt: z.iso.datetime().nullable(),
  refundRequest: z.object({ at: z.iso.datetime(), reason: z.string() }).nullable(),
  refund: z
    .object({
      at: z.iso.datetime(),
      by: z.string(),
      method: paymentMethodSchema,
      date: calendarDate,
      reference: z.string().nullable(),
      reason: z.string().nullable(),
      hasProof: z.boolean(),
    })
    .nullable(),
  donation: z.object({ at: z.iso.datetime(), by: z.string(), note: z.string() }).nullable(),
});

export const paginatedPaymentsSchema = z.object({
  items: z.array(paymentSchema),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
  totalPages: z.number().int(),
});

export const bankAccountSchema = z.object({
  id: z.string(),
  bank: z.string(),
  holder: z.string(),
  iban: z.string(),
  accountNumber: z.string().nullable(),
});

export const payerDuesSchema = z.object({
  overdueMonths: z.number().int(),
  pendingMonths: z.number().int(),
  joiningFee: z.enum(["PAID", "PENDING", "DUE"]),
  isUpToDate: z.boolean(),
  paidThrough: z.string().nullable(),
});

/** ECR-12a — PaymentDetailDto. */
export const paymentDetailSchema = paymentSchema.extend({
  payerDues: payerDuesSchema.nullable(),
  destinationAccount: bankAccountSchema.nullable(),
  bankAccounts: z.array(bankAccountSchema),
  proofContentType: z.string().nullable(),
  permissions: z.object({
    canConfirm: z.boolean(),
    canReject: z.boolean(),
    canVoid: z.boolean(),
    canRefund: z.boolean(),
    blockedReason: z.string().nullable(),
  }),
  history: z.array(
    z.object({
      id: z.string(),
      occurredAt: z.iso.datetime(),
      action: z.string(),
      actorName: z.string(),
      details: z.record(z.string(), z.unknown()).nullable(),
    }),
  ),
});

/** ECR-10 / ECR-11 — BillingOverviewDto. */
export const billingOverviewSchema = z.object({
  payer: z.object({
    id: z.string(),
    memberNumber: z.number().int(),
    fullName: z.string(),
    phone: z.string(),
    status: z.string(),
    occupation: z.string(),
  }),
  dues: payerDuesSchema,
  canPay: z.boolean(),
  cannotPayReason: z.string().nullable(),
  nextOpenMonth: z.string().nullable(),
  lastPayableMonth: z.string(),
  joiningFeeAmount: z.number(),
  monthlyDueAmount: z.number(),
  pendingPayments: z.array(
    z.object({
      id: z.string(),
      submittedAt: z.iso.datetime(),
      origin: paymentOriginSchema,
      description: z.string(),
      total: z.number(),
    }),
  ),
  periodicities: z.array(
    z.object({ periodicity: paymentPeriodicitySchema, months: z.number().int().nullable(), discountPercent: z.number() }),
  ),
  customMaxMonths: z.number().int().nullable(),
  methods: z.array(paymentMethodSchema),
  bankAccounts: z.array(bankAccountSchema),
  multicaixaExpressNumber: z.string().nullable(),
  paymentInstructions: z.string(),
  suggestedReference: z.string(),
  canConfirmImmediately: z.boolean(),
  maxProofBytes: z.number().int(),
});

export const paymentQuoteSchema = z.object({
  months: z.array(z.string()),
  periodLabel: z.string().nullable(),
  lines: z.array(lineSchema),
  subtotal: z.number(),
  discountPercent: z.number(),
  discount: z.number(),
  total: z.number(),
});

export const registerResultSchema = z.object({
  payment: paymentSchema,
  warning: z.string().nullable(),
});

export const batchConfirmResultSchema = z.object({
  results: z.array(
    z.object({ id: z.string(), ok: z.boolean(), receiptNumber: z.string().nullable(), error: z.string().nullable() }),
  ),
  confirmed: z.number().int(),
  failed: z.number().int(),
});

export const receiptListItemSchema = z.object({
  id: z.string(),
  number: z.string(),
  issuedAt: z.iso.datetime(),
  status: receiptStatusSchema,
  paymentId: z.string(),
  payer: payerSchema,
  description: z.string(),
  lineTypes: z.array(paymentLineTypeSchema),
  method: paymentMethodSchema,
  total: z.number(),
  confirmedBy: z.string(),
});

export const paginatedReceiptsSchema = z.object({
  items: z.array(receiptListItemSchema),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
  totalPages: z.number().int(),
});

export const receiptVerificationSchema = z.object({
  number: z.string(),
  issuedOn: calendarDate,
  total: z.number(),
  status: receiptStatusSchema,
  payerInitials: z.string(),
});

export type Payment = z.infer<typeof paymentSchema>;
export type PaymentDetail = z.infer<typeof paymentDetailSchema>;
export type PaginatedPayments = z.infer<typeof paginatedPaymentsSchema>;
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;
export type PaymentLineType = z.infer<typeof paymentLineTypeSchema>;
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type PaymentOrigin = z.infer<typeof paymentOriginSchema>;
export type PaymentPeriodicity = z.infer<typeof paymentPeriodicitySchema>;
export type RejectionReason = z.infer<typeof rejectionReasonSchema>;
export type ReceiptStatus = z.infer<typeof receiptStatusSchema>;
export type TicketStatus = z.infer<typeof ticketStatusSchema>;
export type PaymentLine = z.infer<typeof lineSchema>;
export type BillingOverview = z.infer<typeof billingOverviewSchema>;
export type PaymentQuote = z.infer<typeof paymentQuoteSchema>;
export type BatchConfirmResult = z.infer<typeof batchConfirmResultSchema>;
export type ReceiptListItem = z.infer<typeof receiptListItemSchema>;
export type PaginatedReceipts = z.infer<typeof paginatedReceiptsSchema>;
export type ReceiptVerification = z.infer<typeof receiptVerificationSchema>;
export type BankAccount = z.infer<typeof bankAccountSchema>;

/** O que pagar (UC-08 passo 4 / UC-09 passo 3). */
export const paymentSelectionSchema = z.object({
  includeJoiningFee: z.boolean(),
  periodicity: paymentPeriodicitySchema.nullable(),
  customMonths: z.number().int().min(1).max(24).nullable().optional(),
});

export type PaymentSelection = z.infer<typeof paymentSelectionSchema>;

// ─── Filtros do URL ─────────────────────────────────────────────────────────

const optionalDate = calendarDate.optional().catch(undefined);
const pageParam = z.coerce.number().int().min(1).max(10_000).optional().catch(undefined);

/**
 * Filtros vindos do URL (?status=&type=&method=&origin=&from=&to=&q=&page=).
 * Valores inválidos são ignorados em vez de partirem a página.
 */
export const paymentFiltersSchema = z.object({
  status: paymentStatusSchema.optional().catch(undefined),
  type: paymentLineTypeSchema.optional().catch(undefined),
  method: paymentMethodSchema.optional().catch(undefined),
  origin: paymentOriginSchema.optional().catch(undefined),
  from: optionalDate,
  to: optionalDate,
  q: z.string().trim().max(100).optional().catch(undefined),
  page: pageParam,
});

export type PaymentFilters = z.infer<typeof paymentFiltersSchema>;

type SearchParams = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** searchParams do Next → valores simples (o primeiro, se vier repetido). */
export function parsePaymentFilters(searchParams: SearchParams): PaymentFilters {
  return paymentFiltersSchema.parse({
    status: first(searchParams.status),
    type: first(searchParams.type),
    method: first(searchParams.method),
    origin: first(searchParams.origin),
    from: first(searchParams.from) || undefined,
    to: first(searchParams.to) || undefined,
    q: first(searchParams.q) || undefined,
    page: first(searchParams.page),
  });
}

export const receiptFiltersSchema = z.object({
  status: receiptStatusSchema.optional().catch(undefined),
  type: paymentLineTypeSchema.optional().catch(undefined),
  method: paymentMethodSchema.optional().catch(undefined),
  from: optionalDate,
  to: optionalDate,
  q: z.string().trim().max(100).optional().catch(undefined),
  page: pageParam,
});

export type ReceiptFilters = z.infer<typeof receiptFiltersSchema>;

export function parseReceiptFilters(searchParams: SearchParams): ReceiptFilters {
  return receiptFiltersSchema.parse({
    status: first(searchParams.status),
    type: first(searchParams.type),
    method: first(searchParams.method),
    from: first(searchParams.from) || undefined,
    to: first(searchParams.to) || undefined,
    q: first(searchParams.q) || undefined,
    page: first(searchParams.page),
  });
}

/** Filtros do recibo → query da API (`search` em vez de `q`). */
export function receiptApiQuery(filters: ReceiptFilters): Record<string, string | undefined> {
  return {
    status: filters.status,
    type: filters.type,
    method: filters.method,
    from: filters.from,
    to: filters.to,
    search: filters.q,
  };
}
