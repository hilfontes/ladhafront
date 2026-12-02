import { apiProxy } from "@/lib/api/client";
import { reportCodeSchema, reportQuery } from "@/features/reports/schemas/report.schema";

/** UC-17 — exportação CSV/PDF do relatório com os filtros do URL (auditada na API). */
export async function GET(request: Request, ctx: RouteContext<"/reports/[code]/export">) {
  const { code } = await ctx.params;
  const parsed = reportCodeSchema.safeParse(code);
  if (!parsed.success) return new Response("Not found", { status: 404 });
  const params = Object.fromEntries(new URL(request.url).searchParams.entries());
  const format = params.format === "csv" ? "csv" : "pdf";
  return apiProxy(`/reports/${parsed.data}/export`, { ...reportQuery(params), format });
}
