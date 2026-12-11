import { apiProxy } from "@/lib/api/client";

const ALLOWED = new Set([
  "search",
  "status",
  "duesStatus",
  "occupation",
  "causeLink",
  "clinicalSeverity",
  "provinceId",
  "municipalityId",
  "admittedFrom",
  "admittedTo",
  "format",
  "includeHealthData",
  "reason",
]);

/** UC-02 A1 — exportação CSV/PDF; a API valida e audita o pedido. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = Object.fromEntries([...searchParams.entries()].filter(([key]) => ALLOWED.has(key)));
  return apiProxy("/members/export", query);
}
