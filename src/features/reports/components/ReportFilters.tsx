import { FilterIcon, XIcon } from "lucide-react";
import Link from "next/link";

import { CONTROL_CLASS } from "@/components/forms/FormField";
import { ROUTES } from "@/constants/routes";
import {
  CAUSE_LINK_LABEL,
  CLINICAL_SEVERITY_LABEL,
  DUES_STATUS_LABEL,
  MEMBER_STATUS_LABEL,
  OCCUPATION_LABEL,
} from "@/features/members/constants";
import { PAYMENT_METHOD_LABEL, PAYMENT_TYPE_FILTER_LABEL, RECEIPT_STATUS_LABEL } from "@/features/payments/constants";
import type { ReportCatalog, ReportCode, ReportFilterKey } from "../schemas/report.schema";

const MOVEMENT_LABEL: Record<string, string> = {
  ADMISSION: "Admissões",
  SUSPENSION: "Suspensões",
  INACTIVATION: "Inactivações",
  REACTIVATION: "Reactivações",
};

type Options = Array<{ value: string; label: string }>;
const fromRecord = (record: Record<string, string>): Options =>
  Object.entries(record).map(([value, label]) => ({ value, label }));

interface FieldSpec {
  label: string;
  kind: "text" | "date" | "number" | "select";
  options?: Options;
  /** Texto da opção vazia ("Todos", …). */
  empty?: string;
  required?: boolean;
}

function fieldSpec(key: ReportFilterKey, catalog: ReportCatalog): FieldSpec {
  switch (key) {
    case "search":
      return { label: "Pesquisa (nº, nome, telefone)", kind: "text" };
    case "status":
    case "memberStatus":
      return { label: "Estado do associado", kind: "select", options: fromRecord(MEMBER_STATUS_LABEL), empty: "Todos" };
    case "duesStatus":
      return { label: "Situação de quotas", kind: "select", options: fromRecord(DUES_STATUS_LABEL), empty: "Todas" };
    case "occupation":
      return { label: "Situação profissional", kind: "select", options: fromRecord(OCCUPATION_LABEL), empty: "Todas" };
    case "causeLink":
      return { label: "Ligação à causa", kind: "select", options: fromRecord(CAUSE_LINK_LABEL), empty: "Todas" };
    case "clinicalSeverity":
      return {
        label: "Classificação clínica (hemofilia)",
        kind: "select",
        options: fromRecord(CLINICAL_SEVERITY_LABEL),
        empty: "Todas",
      };
    case "provinceId":
      return {
        label: "Província",
        kind: "select",
        options: catalog.provinces.map((p) => ({ value: p.id, label: p.label })),
        empty: "Todas",
      };
    case "admittedFrom":
      return { label: "Admitidos desde", kind: "date" };
    case "admittedTo":
      return { label: "Admitidos até", kind: "date" };
    case "year":
      return {
        label: "Ano",
        kind: "select",
        options: catalog.years.map((y) => ({ value: String(y), label: String(y) })),
        empty: "Ano corrente",
      };
    case "minMonths":
      return { label: "Mínimo de meses em atraso", kind: "number" };
    case "from":
      return { label: "Desde", kind: "date" };
    case "to":
      return { label: "Até", kind: "date" };
    case "type":
      return { label: "Tipo", kind: "select", options: fromRecord(PAYMENT_TYPE_FILTER_LABEL), empty: "Todos" };
    case "method":
      return { label: "Método", kind: "select", options: fromRecord(PAYMENT_METHOD_LABEL), empty: "Todos" };
    case "accountId":
      return {
        label: "Conta de destino",
        kind: "select",
        options: catalog.bankAccounts.map((a) => ({ value: a.id, label: a.label })),
        empty: "Todas",
      };
    case "receiptStatus":
      return { label: "Estado do recibo", kind: "select", options: fromRecord(RECEIPT_STATUS_LABEL), empty: "Todos" };
    case "activityId":
      return {
        label: "Actividade",
        kind: "select",
        options: catalog.activities.map((a) => ({ value: a.id, label: a.label })),
        empty: "Escolha a actividade…",
        required: true,
      };
    case "movement":
      return { label: "Tipo de movimento", kind: "select", options: fromRecord(MOVEMENT_LABEL), empty: "Todos" };
  }
}

interface ReportFiltersProps {
  code: ReportCode;
  catalog: ReportCatalog;
  filters: ReportFilterKey[];
  values: Partial<Record<ReportFilterKey, string>>;
}

/** Filtros do relatório: formulário GET (os filtros ficam no URL e funcionam sem JavaScript). */
export function ReportFilters({ code, catalog, filters, values }: ReportFiltersProps) {
  const hasValues = Object.keys(values).length > 0;
  const periodHint = filters.includes("from") ? "Sem datas: o mês corrente." : null;
  return (
    <form method="get" className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {filters.map((key) => {
          const spec = fieldSpec(key, catalog);
          const id = `report-${key}`;
          return (
            <div key={key} className="space-y-1">
              <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
                {spec.label}
                {spec.required && <span className="text-destructive"> *</span>}
              </label>
              {spec.kind === "select" ? (
                <select id={id} name={key} defaultValue={values[key] ?? ""} className={CONTROL_CLASS}>
                  <option value="">{spec.empty}</option>
                  {spec.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={id}
                  name={key}
                  type={spec.kind === "number" ? "number" : spec.kind}
                  min={spec.kind === "number" ? 1 : undefined}
                  defaultValue={values[key] ?? ""}
                  className={CONTROL_CLASS}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/85"
        >
          <FilterIcon className="size-4" /> Aplicar filtros
        </button>
        {hasValues && (
          <Link
            href={ROUTES.report(code)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-medium hover:bg-muted"
          >
            <XIcon className="size-4" /> Limpar
          </Link>
        )}
        {periodHint && <span className="text-xs text-muted-foreground">{periodHint}</span>}
      </div>
    </form>
  );
}
