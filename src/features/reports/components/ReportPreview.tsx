import { CircleAlertIcon, InfoIcon } from "lucide-react";

import { formatDateTime, formatKz } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Report, ReportCell, ReportColumnKind } from "../schemas/report.schema";

const DUES_CELL: Record<string, { symbol: string; label: string; className: string }> = {
  PAID: { symbol: "✓", label: "Paga", className: "bg-success/12 text-success" },
  PENDING: { symbol: "…", label: "Por confirmar", className: "bg-warning/15 text-warning" },
  OVERDUE: { symbol: "✗", label: "Em atraso", className: "bg-brand-red/12 text-brand-red" },
  OPEN: { symbol: "·", label: "Por vencer", className: "text-muted-foreground" },
  PAUSED: { symbol: "–", label: "Suspensão/inactivo", className: "text-muted-foreground" },
  NA: { symbol: "", label: "Antes da admissão", className: "" },
};

const NUMERIC: ReportColumnKind[] = ["money", "number"];

function formatCell(value: ReportCell, kind: ReportColumnKind): string {
  if (value === null || value === "") return "—";
  switch (kind) {
    case "money":
      return formatKz(Number(value));
    case "date": {
      const [y, m, d] = String(value).slice(0, 10).split("-");
      return `${d}/${m}/${y}`;
    }
    case "datetime":
      return formatDateTime(String(value));
    default:
      return String(value);
  }
}

/** ECR-29 — pré-visualização do relatório no ecrã. */
export function ReportPreview({ report }: { report: Report }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span>Gerado em {formatDateTime(report.generatedAt)}</span>
        {report.filters.map((f) => (
          <span key={f.label}>
            {f.label}: <span className="font-medium text-foreground">{f.value}</span>
          </span>
        ))}
      </div>

      {report.summary.length > 0 && (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {report.summary.map((s) => (
            <div key={s.label} className="rounded-2xl border bg-card p-3 shadow-xs">
              <dt className="text-xs text-muted-foreground">{s.label}</dt>
              <dd className="mt-0.5 text-lg font-bold tabular-nums">{formatCell(s.value, s.kind)}</dd>
            </div>
          ))}
        </dl>
      )}

      {report.truncated && (
        <p className="flex items-center gap-2 rounded-xl bg-warning/10 p-3 text-sm">
          <CircleAlertIcon className="size-4 shrink-0 text-warning" />
          A pré-visualização mostra as primeiras 300 linhas de cada tabela. A exportação CSV/PDF inclui todas.
        </p>
      )}

      {report.sections.map((section, index) => (
        <section key={section.title ?? index} className="space-y-2">
          {section.title && (
            <h2 className="text-base font-bold">
              {section.title} <span className="text-sm font-normal text-muted-foreground">({section.rowCount})</span>
            </h2>
          )}
          <div className="overflow-x-auto rounded-2xl border bg-card shadow-xs">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b bg-muted/60 text-left text-xs font-semibold text-muted-foreground">
                  {section.columns.map((c) => (
                    <th
                      key={c.key}
                      scope="col"
                      className={cn(
                        "px-3 py-2.5 whitespace-nowrap",
                        NUMERIC.includes(c.kind) && "text-right",
                        c.kind === "dues" && "px-1 text-center",
                      )}
                    >
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {section.rows.length === 0 && (
                  <tr>
                    <td colSpan={section.columns.length} className="px-3 py-8 text-center text-muted-foreground">
                      Sem registos para estes filtros.
                    </td>
                  </tr>
                )}
                {section.rows.map((row, r) => (
                  <tr key={r} className="border-b last:border-b-0 hover:bg-muted/30">
                    {section.columns.map((c) => {
                      const value = row[c.key] ?? null;
                      if (c.kind === "dues") {
                        const cell = DUES_CELL[String(value)] ?? DUES_CELL.NA;
                        return (
                          <td key={c.key} className="px-1 py-1.5 text-center">
                            <span
                              title={cell.label}
                              aria-label={cell.label}
                              className={cn(
                                "inline-flex size-7 items-center justify-center rounded-md font-bold",
                                cell.className,
                              )}
                            >
                              {cell.symbol}
                            </span>
                          </td>
                        );
                      }
                      return (
                        <td
                          key={c.key}
                          className={cn(
                            "px-3 py-2 align-top",
                            NUMERIC.includes(c.kind) && "text-right whitespace-nowrap tabular-nums",
                            (c.kind === "date" || c.kind === "datetime") && "whitespace-nowrap",
                          )}
                        >
                          {formatCell(value, c.kind)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              {section.totals && (
                <tfoot>
                  <tr className="border-t-2 bg-muted/40 font-semibold">
                    {section.columns.map((c) => {
                      const value = section.totals?.[c.key] ?? null;
                      const kind = c.kind === "dues" ? "money" : c.kind;
                      return (
                        <td
                          key={c.key}
                          className={cn(
                            "px-3 py-2.5",
                            (NUMERIC.includes(kind) || c.kind === "dues") && "text-right whitespace-nowrap tabular-nums",
                            c.kind === "dues" && "px-1 text-xs",
                          )}
                        >
                          {value === null ? "" : formatCell(value, kind)}
                        </td>
                      );
                    })}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </section>
      ))}

      {report.notes.map((note) => (
        <p key={note} className="flex gap-2 text-xs text-muted-foreground">
          <InfoIcon className="mt-0.5 size-3.5 shrink-0" /> {note}
        </p>
      ))}
    </div>
  );
}
