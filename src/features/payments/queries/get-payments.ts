import "server-only";

import { z } from "zod";

import { ApiError, apiGet } from "@/lib/api/client";
import { getPortalMemberId, portalHeaders } from "@/lib/portal-session";
import { PAYMENTS_PAGE_SIZE } from "../constants";
import {
  billingOverviewSchema,
  paginatedPaymentsSchema,
  paginatedReceiptsSchema,
  paymentDetailSchema,
  receiptApiQuery,
  receiptVerificationSchema,
  type BillingOverview,
  type PaginatedPayments,
  type PaginatedReceipts,
  type PaymentDetail,
  type PaymentFilters,
  type ReceiptFilters,
  type ReceiptVerification,
} from "../schemas/payment.schema";

interface PaymentListOptions {
  page?: number;
  limit?: number;
  /** Só os pagamentos deste associado (detalhe do associado). */
  memberId?: string;
  /** `oldest` = fila "Por confirmar" (UC-10). */
  order?: "newest" | "oldest";
  /** UC-15 — `false`: sem as reservas à espera do comprovativo (fila). */
  awaitingProof?: boolean;
  /** Compras de ingressos desta actividade. */
  activityId?: string;
}

export async function getPayments(
  filters: PaymentFilters,
  { page, limit = PAYMENTS_PAGE_SIZE, memberId, order, awaitingProof, activityId }: PaymentListOptions = {},
): Promise<PaginatedPayments> {
  return apiGet("/payments", paginatedPaymentsSchema, {
    status: filters.status,
    type: filters.type,
    method: filters.method,
    origin: filters.origin,
    from: filters.from,
    to: filters.to,
    search: filters.q,
    memberId,
    activityId,
    order,
    awaitingProof,
    page: page ?? filters.page ?? 1,
    limit,
  });
}

/** Lança ApiError (404) se não existir — a página chama notFound(). */
export function getPayment(id: string): Promise<PaymentDetail> {
  return apiGet(`/payments/${encodeURIComponent(id)}`, paymentDetailSchema);
}

export function getBillingOverview(memberId: string): Promise<BillingOverview> {
  return apiGet(`/payments/billing/${encodeURIComponent(memberId)}`, billingOverviewSchema);
}

export async function getPendingCount(): Promise<number> {
  const { count } = await apiGet("/payments/pending/count", z.object({ count: z.number().int() }));
  return count;
}

export function getReceipts(filters: ReceiptFilters): Promise<PaginatedReceipts> {
  return apiGet("/receipts", paginatedReceiptsSchema, {
    ...receiptApiQuery(filters),
    page: filters.page ?? 1,
    limit: PAYMENTS_PAGE_SIZE,
  });
}

// ─── Portal do associado ────────────────────────────────────────────────────

async function portalMember(): Promise<string> {
  const memberId = await getPortalMemberId();
  if (!memberId) throw new Error("Portal sem sessão");
  return memberId;
}

export async function getMyBilling(): Promise<BillingOverview> {
  const memberId = await portalMember();
  return apiGet("/portal/billing", billingOverviewSchema, {}, await portalHeaders(memberId));
}

export async function getMyPayments(
  filters: Pick<PaymentFilters, "status" | "type" | "page"> & { year?: number },
): Promise<PaginatedPayments> {
  const memberId = await portalMember();
  return apiGet(
    "/portal/payments",
    paginatedPaymentsSchema,
    { status: filters.status, type: filters.type, year: filters.year, page: filters.page ?? 1, limit: PAYMENTS_PAGE_SIZE },
    await portalHeaders(memberId),
  );
}

// ─── Verificação pública (UC-12 A3) ─────────────────────────────────────────

export type VerificationOutcome =
  | { kind: "found"; receipt: ReceiptVerification }
  | { kind: "not-found" }
  | { kind: "rate-limited" };

export async function verifyReceiptCode(code: string): Promise<VerificationOutcome> {
  const normalized = code.replace(/[\s-]/g, "").toUpperCase();
  if (!/^[A-Z0-9]{8}$/.test(normalized)) return { kind: "not-found" };
  try {
    const receipt = await apiGet(`/public/receipts/verify/${normalized}`, receiptVerificationSchema);
    return { kind: "found", receipt };
  } catch (err) {
    if (err instanceof ApiError && err.status === 429) return { kind: "rate-limited" };
    if (err instanceof ApiError && err.status === 404) return { kind: "not-found" };
    throw err;
  }
}
