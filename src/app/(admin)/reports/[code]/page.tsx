import { ArrowLeftIcon, CircleAlertIcon, FileDownIcon, FileSpreadsheetIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { ReportFilters } from "@/features/reports/components/ReportFilters";
import { ReportPreview } from "@/features/reports/components/ReportPreview";
import { getReport, getReportCatalog, type ReportOutcome } from "@/features/reports/queries/reports.queries";
import {
  REPORT_FILTER_KEYS,
  reportCodeSchema,
  reportQuery,
  type ReportCatalog,
  type ReportCode,
  type ReportFilterKey,
} from "@/features/reports/schemas/report.schema";
import { logger } from "@/lib/logger";

export const metadata: Metadata = { title: "Relatório" };

type Params = PageProps<"/reports/[code]">;

/** UC-17 — ECR-29: filtros, pré-visualização e exportação de um relatório. */
export default function ReportPage({ params, searchParams }: Params) {
  return (
    <div className="space-y-5">
      <Link
        href={ROUTES.reports}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> Relatórios
      </Link>
      <Suspense fallback={<ReportSkeleton />}>
        <ReportContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ReportContent({ params, searchParams }: Pick<Params, "params" | "searchParams">) {
  // Fora do try/catch: no prerender, connection() rejeita de propósito.
  await connection();
  const parsed = reportCodeSchema.safeParse((await params).code);
  if (!parsed.success) notFound();
  const code: ReportCode = parsed.data;
  const values = reportQuery(await searchParams);
  let catalog: ReportCatalog;
  let outcome: ReportOutcome | null;
  try {
    catalog = await getReportCatalog();
    // R-06 sem actividade: mostra só os filtros.
    outcome = code === "R-06" && !values.activityId ? null : await getReport(code, values);
  } catch (err) {
    logger.error({ err: String(err), code }, "Failed to load report");
    return <SectionError title="Não foi possível gerar o relatório." />;
  }
  const entry = catalog.reports.find((r) => r.code === code)!;
  const filters = entry.filters.filter((f): f is ReportFilterKey =>
    (REPORT_FILTER_KEYS as readonly string[]).includes(f),
  );
  const query = new URLSearchParams(values).toString();
  const canExport = outcome?.kind === "ok";

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-wide text-primary">{code}</p>
          <h1 className="text-2xl font-bold">{entry.title}</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{entry.description}</p>
        </div>
        {canExport && (
          <div className="flex gap-2">
            <a
              href={ROUTES.reportExport(code, "csv", query)}
              className="inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold hover:bg-muted"
            >
              <FileSpreadsheetIcon className="size-4" /> CSV
            </a>
            <a
              href={ROUTES.reportExport(code, "pdf", query)}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/85"
            >
              <FileDownIcon className="size-4" /> PDF
            </a>
          </div>
        )}
      </header>

      <ReportFilters code={code} catalog={catalog} filters={filters} values={values} />

      {outcome === null ? (
        <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
          Escolha a actividade para ver as vendas.
        </p>
      ) : outcome.kind === "invalid" ? (
        <p role="alert" className="flex items-center gap-2 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm">
          <CircleAlertIcon className="size-4 shrink-0 text-warning" /> {outcome.message}
        </p>
      ) : (
        <ReportPreview report={outcome.report} />
      )}
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-4" aria-busy aria-label="A gerar o relatório">
      <Skeleton className="h-16 w-2/3" />
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-80 w-full rounded-2xl" />
    </div>
  );
}
