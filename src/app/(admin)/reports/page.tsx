import { ChevronRightIcon, FileBarChartIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { PageHeader } from "@/components/layout/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { getReportCatalog } from "@/features/reports/queries/reports.queries";
import type { ReportCatalog } from "@/features/reports/schemas/report.schema";
import { logger } from "@/lib/logger";

export const metadata: Metadata = {
  title: "Relatórios",
  description: "Relatórios R-01 a R-08 com filtros, pré-visualização e exportação CSV/PDF (UC-17).",
};

/** UC-17 — ECR-29: lista de relatórios. */
export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Relatórios"
        description="Cada relatório tem filtros, pré-visualização e exportação em CSV e PDF. As exportações ficam registadas na auditoria."
      />
      <Suspense
        fallback={
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
        }
      >
        <Catalog />
      </Suspense>
    </div>
  );
}

async function Catalog() {
  await connection();
  let catalog: ReportCatalog;
  try {
    catalog = await getReportCatalog();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load report catalog");
    return <SectionError title="Não foi possível carregar os relatórios." />;
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {catalog.reports.map((report) => (
        <li key={report.code}>
          <Link
            href={ROUTES.report(report.code)}
            className="group flex h-full gap-4 rounded-2xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/40 hover:bg-primary/[0.03]"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileBarChartIcon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="text-xs font-bold tracking-wide text-primary">{report.code}</span>
              <span className="block font-semibold">{report.title}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{report.description}</span>
            </span>
            <ChevronRightIcon className="size-5 shrink-0 self-center text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
