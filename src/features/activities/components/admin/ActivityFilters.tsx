import { SearchIcon } from "lucide-react";
import Link from "next/link";

import { CONTROL_CLASS } from "@/components/forms/FormField";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { ACTIVITY_CATEGORY_LABEL } from "../../constants";
import type { ActivityCategory, ActivityFilters as Filters, ActivityStatus } from "../../schemas/activity.schema";

const STATUS_OPTIONS: Array<{ value: ActivityStatus; label: string }> = [
  { value: "DRAFT", label: "Rascunho" },
  { value: "PUBLISHED", label: "Publicada (vendas abertas)" },
  { value: "SALES_CLOSED", label: "Vendas encerradas" },
  { value: "COMPLETED", label: "Realizada" },
  { value: "CANCELLED", label: "Cancelada" },
];

/** ECR-17 — filtros (formulário GET: funciona sem JavaScript). */
export function ActivityFilters({ filters }: { filters: Filters }) {
  const hasFilters = Boolean(filters.status || filters.category || filters.from || filters.to || filters.q);
  return (
    <form method="get" className="grid gap-2 rounded-2xl border bg-card p-3 shadow-xs sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto_auto_auto]">
      <label className="relative">
        <span className="sr-only">Pesquisar</span>
        <SearchIcon aria-hidden className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
        <input
          type="search"
          name="q"
          defaultValue={filters.q ?? ""}
          placeholder="Título ou local"
          className={cn(CONTROL_CLASS, "pl-9")}
        />
      </label>
      <select name="status" defaultValue={filters.status ?? ""} aria-label="Estado" className={CONTROL_CLASS}>
        <option value="">Todos os estados</option>
        {STATUS_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <select name="category" defaultValue={filters.category ?? ""} aria-label="Categoria" className={CONTROL_CLASS}>
        <option value="">Todas as categorias</option>
        {(Object.keys(ACTIVITY_CATEGORY_LABEL) as ActivityCategory[]).map((category) => (
          <option key={category} value={category}>
            {ACTIVITY_CATEGORY_LABEL[category]}
          </option>
        ))}
      </select>
      <input type="date" name="from" defaultValue={filters.from ?? ""} aria-label="De" className={CONTROL_CLASS} />
      <input type="date" name="to" defaultValue={filters.to ?? ""} aria-label="Até" className={CONTROL_CLASS} />
      <div className="flex gap-2">
        <button
          type="submit"
          className="h-10 flex-1 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/85"
        >
          Filtrar
        </button>
        {hasFilters && (
          <Link
            href={ROUTES.activities.list}
            className="inline-flex h-10 items-center rounded-full border px-4 text-sm font-medium hover:bg-muted"
          >
            Limpar
          </Link>
        )}
      </div>
    </form>
  );
}
