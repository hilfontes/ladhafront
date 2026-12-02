import "server-only";

import { ApiError, apiGet } from "@/lib/api/client";
import {
  reportCatalogSchema,
  reportSchema,
  type Report,
  type ReportCatalog,
  type ReportCode,
  type ReportFilterKey,
} from "../schemas/report.schema";

export function getReportCatalog(): Promise<ReportCatalog> {
  return apiGet("/reports", reportCatalogSchema);
}

export type ReportOutcome = { kind: "ok"; report: Report } | { kind: "invalid"; message: string };

/** Pré-visualização; filtros inválidos (422) mostram-se como aviso, não como erro da página. */
export async function getReport(
  code: ReportCode,
  query: Partial<Record<ReportFilterKey, string>>,
): Promise<ReportOutcome> {
  try {
    return { kind: "ok", report: await apiGet(`/reports/${code}`, reportSchema, query) };
  } catch (err) {
    if (err instanceof ApiError && (err.status === 422 || err.status === 400)) {
      return {
        kind: "invalid",
        message: code === "R-06" ? "Escolha a actividade." : "Os filtros indicados não são válidos.",
      };
    }
    throw err;
  }
}
