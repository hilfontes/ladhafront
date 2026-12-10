import "server-only";

import { z } from "zod";

import { apiGet } from "@/lib/api/client";
import { getPortalMemberId, portalHeaders } from "@/lib/portal-session";
import {
  activityDetailSchema,
  activitySalesSchema,
  activitySchema,
  cancellationImpactSchema,
  financialSummarySchema,
  myTicketsGroupSchema,
  paginatedActivitiesSchema,
  portalActivityDetailSchema,
  reservationInfoSchema,
  saleOptionsSchema,
  type Activity,
  type ActivityDetail,
  type ActivityFilters,
  type ActivitySales,
  type CancellationImpact,
  type FinancialSummary,
  type MyTicketsGroup,
  type PaginatedActivities,
  type PortalActivityDetail,
  type ReservationInfo,
  type SaleOptions,
} from "../schemas/activity.schema";

export const ACTIVITIES_PAGE_SIZE = 20;

/** ECR-17 — lista (admin). */
export function getActivities(filters: ActivityFilters): Promise<PaginatedActivities> {
  return apiGet("/activities", paginatedActivitiesSchema, {
    status: filters.status,
    category: filters.category,
    from: filters.from,
    to: filters.to,
    search: filters.q,
    page: filters.page ?? 1,
    limit: ACTIVITIES_PAGE_SIZE,
  });
}

/** Lança ApiError (404) se não existir — a página chama notFound(). */
export function getActivity(id: string): Promise<ActivityDetail> {
  return apiGet(`/activities/${encodeURIComponent(id)}`, activityDetailSchema);
}

export function getActivitySales(id: string): Promise<ActivitySales> {
  return apiGet(`/activities/${encodeURIComponent(id)}/sales`, activitySalesSchema);
}

export function getFinancialSummary(id: string): Promise<FinancialSummary> {
  return apiGet(`/activities/${encodeURIComponent(id)}/financial-summary`, financialSummarySchema);
}

export function getCancellationImpact(id: string): Promise<CancellationImpact> {
  return apiGet(`/activities/${encodeURIComponent(id)}/cancellation-impact`, cancellationImpactSchema);
}

/** ECR-20 — opções de venda para o comprador (associado ou externo). */
export function getSaleOptions(
  id: string,
  options: { memberId?: string; doorSale?: boolean } = {},
): Promise<SaleOptions> {
  return apiGet(`/activities/${encodeURIComponent(id)}/sale-options`, saleOptionsSchema, {
    memberId: options.memberId,
    doorSale: options.doorSale,
  });
}

// ─── Portal ─────────────────────────────────────────────────────────────────

async function portalMember(): Promise<string> {
  const memberId = await getPortalMemberId();
  if (!memberId) throw new Error("Portal sem sessão");
  return memberId;
}

export async function getPortalActivities(): Promise<Activity[]> {
  const memberId = await portalMember();
  return apiGet("/portal/activities", z.array(activitySchema), {}, await portalHeaders(memberId));
}

export async function getPortalActivity(id: string): Promise<PortalActivityDetail> {
  const memberId = await portalMember();
  return apiGet(
    `/portal/activities/${encodeURIComponent(id)}`,
    portalActivityDetailSchema,
    {},
    await portalHeaders(memberId),
  );
}

export async function getMyTickets(): Promise<MyTicketsGroup[]> {
  const memberId = await portalMember();
  return apiGet("/portal/tickets", z.array(myTicketsGroupSchema), {}, await portalHeaders(memberId));
}

export async function getReservationInfo(paymentId: string): Promise<ReservationInfo> {
  const memberId = await portalMember();
  return apiGet(
    `/portal/tickets/${encodeURIComponent(paymentId)}/payment-info`,
    reservationInfoSchema,
    {},
    await portalHeaders(memberId),
  );
}
