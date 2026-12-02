import "server-only";

import { apiGet } from "@/lib/api/client";
import { dashboardSummarySchema, type DashboardSummary } from "../schemas/dashboard-summary.schema";

export async function getDashboardSummary(): Promise<DashboardSummary> {
  return apiGet("/dashboard/summary", dashboardSummarySchema);
}
