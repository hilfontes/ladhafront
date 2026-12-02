import { z } from "zod";

import {
  bankAccountSchema,
  lineSchema,
  paymentMethodSchema,
  paymentOriginSchema,
  paymentSchema,
  paymentStatusSchema,
} from "@/features/payments/schemas/payment.schema";

export const activityStatusSchema = z.enum(["DRAFT", "PUBLISHED", "SALES_CLOSED", "COMPLETED", "CANCELLED"]);

export const activityCategorySchema = z.enum(["FUNDRAISING", "TRAINING", "SOCIAL", "AWARENESS", "SPORTS", "OTHER"]);

export const activityEditModeSchema = z.enum(["FULL", "WITH_SALES", "SALES_CLOSED", "READ_ONLY"]);

const isoNullable = z.iso.datetime().nullable();

export const ticketTypeSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number(),
  quantity: z.number().int().nullable(),
  membersOnly: z.boolean(),
  requiresDuesUpToDate: z.boolean(),
  active: z.boolean(),
  /** Reservados + emitidos. */
  sold: z.number().int(),
  /** Disponíveis (tipo e lotação); null = sem limite. */
  remaining: z.number().int().nullable(),
});

/** Contrato de ActivityResponseDto (lista, carrossel, portal). */
export const activitySchema = z.object({
  id: z.string(),
  title: z.string(),
  category: activityCategorySchema,
  description: z.string(),
  startsAt: isoNullable,
  endsAt: isoNullable,
  location: z.string(),
  city: z.string(),
  posterUrl: z.string().startsWith("/uploads/").nullable(),
  status: activityStatusSchema,
  salesOpen: z.boolean(),
  salesStartAt: isoNullable,
  salesEndAt: isoNullable,
  maxPerPurchase: z.number().int(),
  capacity: z.number().int().nullable(),
  ticketsSold: z.number().int(),
  ticketsRemaining: z.number().int().nullable(),
  soldOut: z.boolean(),
  lowestPrice: z.number().nullable(),
  ticketTypes: z.array(ticketTypeSchema),
});

/** ECR-17 — linha da lista. */
export const activityListItemSchema = activitySchema.extend({ confirmedRevenue: z.number() });

export const paginatedActivitiesSchema = z.object({
  items: z.array(activityListItemSchema),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
  totalPages: z.number().int(),
});

/** ECR-19 — ActivityDetailDto. */
export const activityDetailSchema = activityListItemSchema.extend({
  visibleInPortal: z.boolean(),
  publishedAt: isoNullable,
  cancellation: z.object({ at: z.iso.datetime(), by: z.string(), reason: z.string() }).nullable(),
  editMode: activityEditModeSchema,
  lockedTicketTypeIds: z.array(z.string()),
  buyers: z.number().int(),
  permissions: z.object({
    canEdit: z.boolean(),
    canPublish: z.boolean(),
    canCloseSales: z.boolean(),
    canReopenSales: z.boolean(),
    canCancel: z.boolean(),
    canDelete: z.boolean(),
    canSell: z.boolean(),
    canDoorSell: z.boolean(),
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

export const activitySaveResultSchema = z.object({ activity: activityDetailSchema, warning: z.string().nullable() });

// ─── Ingressos (UC-14 a UC-16) ──────────────────────────────────────────────

export const ticketQuoteSchema = z.object({
  lines: z.array(lineSchema),
  count: z.number().int(),
  total: z.number(),
});

export const ticketTypeOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number(),
  remaining: z.number().int().nullable(),
  membersOnly: z.boolean(),
  requiresDuesUpToDate: z.boolean(),
  available: z.boolean(),
  unavailableReason: z.string().nullable(),
});

/** ECR-20 — SaleOptionsDto. */
export const saleOptionsSchema = z.object({
  activity: activitySchema,
  doorSale: z.boolean(),
  cannotSellReason: z.string().nullable(),
  ticketTypes: z.array(ticketTypeOptionSchema),
  buyer: z
    .object({
      memberId: z.string(),
      memberNumber: z.number().int(),
      fullName: z.string(),
      phone: z.string(),
      status: z.string(),
      duesUpToDate: z.boolean(),
    })
    .nullable(),
  methods: z.array(paymentMethodSchema),
  bankAccounts: z.array(bankAccountSchema),
  canConfirmImmediately: z.boolean(),
  maxProofBytes: z.number().int(),
});

export const externalBuyerSchema = z.object({ name: z.string(), phone: z.string(), email: z.string().nullable() });

export const ticketPurchaseStateSchema = z.enum([
  "AWAITING_PROOF",
  "AWAITING_CONFIRMATION",
  "ISSUED",
  "EXPIRED",
  "CANCELLED",
  "VOIDED",
  "TO_REFUND",
  "REFUNDED",
  "DONATED",
]);

export const activitySaleRowSchema = z.object({
  paymentId: z.string(),
  submittedAt: z.iso.datetime(),
  buyerName: z.string(),
  memberNumber: z.number().int().nullable(),
  memberId: z.string().nullable(),
  phone: z.string().nullable(),
  origin: paymentOriginSchema,
  items: z.string(),
  quantity: z.number().int(),
  total: z.number(),
  status: paymentStatusSchema,
  state: ticketPurchaseStateSchema,
  stateLabel: z.string(),
  ticketNumbers: z.array(z.string()),
  receiptNumber: z.string().nullable(),
});

export const activitySalesSchema = z.object({
  rows: z.array(activitySaleRowSchema),
  issued: z.number().int(),
  pending: z.number().int(),
});

const financialRowSchema = z.object({
  ticketTypeName: z.string(),
  pendingQuantity: z.number(),
  confirmedQuantity: z.number(),
  pendingAmount: z.number(),
  confirmedAmount: z.number(),
  toRefundAmount: z.number(),
  refundedAmount: z.number(),
  donationAmount: z.number(),
});

export const financialSummarySchema = z.object({ rows: z.array(financialRowSchema), totals: financialRowSchema });

export const cancellationImpactSchema = z.object({
  issuedTickets: z.number().int(),
  confirmedPurchases: z.number().int(),
  confirmedAmount: z.number(),
  pendingPurchases: z.number().int(),
  pendingTickets: z.number().int(),
});

export const cancelResultSchema = z.object({
  activity: activityDetailSchema,
  rejected: z.number().int(),
  toRefund: z.number().int(),
});

// ─── Portal ─────────────────────────────────────────────────────────────────

export const portalActivityDetailSchema = z.object({
  activity: activitySchema,
  ticketTypes: z.array(ticketTypeOptionSchema),
  canBuy: z.boolean(),
  cannotBuyReason: z.string().nullable(),
  reservationHours: z.number().int(),
  myPending: z.array(
    z.object({
      paymentId: z.string(),
      awaitingProof: z.boolean(),
      expiresAt: isoNullable,
      count: z.number().int(),
    }),
  ),
});

export const reservationInfoSchema = z.object({
  payment: paymentSchema,
  activity: activitySchema.nullable(),
  bankAccounts: z.array(bankAccountSchema),
  methods: z.array(paymentMethodSchema),
  multicaixaExpressNumber: z.string().nullable(),
  paymentInstructions: z.string(),
  suggestedReference: z.string(),
  maxProofBytes: z.number().int(),
  maxAgeDays: z.number().int(),
});

export const myTicketsGroupSchema = z.object({
  activity: activitySchema,
  purchases: z.array(
    z.object({ payment: paymentSchema, state: ticketPurchaseStateSchema, stateLabel: z.string() }),
  ),
});

export type Activity = z.infer<typeof activitySchema>;
export type ActivityListItem = z.infer<typeof activityListItemSchema>;
export type PaginatedActivities = z.infer<typeof paginatedActivitiesSchema>;
export type ActivityDetail = z.infer<typeof activityDetailSchema>;
export type ActivityStatus = z.infer<typeof activityStatusSchema>;
export type ActivityCategory = z.infer<typeof activityCategorySchema>;
export type ActivityEditMode = z.infer<typeof activityEditModeSchema>;
export type TicketType = z.infer<typeof ticketTypeSchema>;
export type TicketQuote = z.infer<typeof ticketQuoteSchema>;
export type TicketTypeOption = z.infer<typeof ticketTypeOptionSchema>;
export type SaleOptions = z.infer<typeof saleOptionsSchema>;
export type ExternalBuyer = z.infer<typeof externalBuyerSchema>;
export type TicketPurchaseState = z.infer<typeof ticketPurchaseStateSchema>;
export type ActivitySales = z.infer<typeof activitySalesSchema>;
export type ActivitySaleRow = z.infer<typeof activitySaleRowSchema>;
export type FinancialSummary = z.infer<typeof financialSummarySchema>;
export type CancellationImpact = z.infer<typeof cancellationImpactSchema>;
export type PortalActivityDetail = z.infer<typeof portalActivityDetailSchema>;
export type ReservationInfo = z.infer<typeof reservationInfoSchema>;
export type MyTicketsGroup = z.infer<typeof myTicketsGroupSchema>;

// ─── Formulário (ECR-18) ────────────────────────────────────────────────────

export const ticketTypeInputSchema = z.object({
  id: z.uuid().nullable().optional(),
  name: z.string().max(60),
  price: z.number().min(0).max(100_000_000),
  quantity: z.number().int().min(1).nullable(),
  membersOnly: z.boolean(),
  requiresDuesUpToDate: z.boolean(),
  active: z.boolean(),
});

/** Corpo de POST/PUT /activities. Datas em ISO 8601 com fuso. */
export const activityInputSchema = z.object({
  title: z.string().max(200),
  category: activityCategorySchema,
  description: z.string().max(6000).nullable(),
  startsAt: z.iso.datetime({ offset: true }).nullable(),
  endsAt: z.iso.datetime({ offset: true }).nullable(),
  location: z.string().max(300).nullable(),
  city: z.string().max(300).nullable(),
  capacity: z.number().int().min(1).nullable(),
  salesStartAt: z.iso.datetime({ offset: true }).nullable(),
  salesEndAt: z.iso.datetime({ offset: true }).nullable(),
  maxPerPurchase: z.number().int().min(1).max(100).nullable(),
  visibleInPortal: z.boolean(),
  ticketTypes: z.array(ticketTypeInputSchema).max(20),
});

export type ActivityInput = z.infer<typeof activityInputSchema>;
export type TicketTypeInput = z.infer<typeof ticketTypeInputSchema>;

// ─── Filtros do URL (ECR-17) ────────────────────────────────────────────────

const calendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const activityFiltersSchema = z.object({
  status: activityStatusSchema.optional().catch(undefined),
  category: activityCategorySchema.optional().catch(undefined),
  from: calendarDate.optional().catch(undefined),
  to: calendarDate.optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).optional().catch(undefined),
});

export type ActivityFilters = z.infer<typeof activityFiltersSchema>;

type SearchParams = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export function parseActivityFilters(searchParams: SearchParams): ActivityFilters {
  return activityFiltersSchema.parse({
    status: first(searchParams.status),
    category: first(searchParams.category),
    from: first(searchParams.from) || undefined,
    to: first(searchParams.to) || undefined,
    q: first(searchParams.q) || undefined,
    page: first(searchParams.page),
  });
}
