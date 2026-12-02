"use client";

import { ChevronDownIcon, SearchIcon, XIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";
import {
  PAYMENT_METHOD_LABEL,
  PAYMENT_ORIGIN_LABEL,
  PAYMENT_STATUS_TABS,
  PAYMENT_TYPE_FILTER_LABEL,
} from "../constants";
import { parsePaymentFilters, type PaymentFilters as Filters } from "../schemas/payment.schema";

const SEARCH_DEBOUNCE_MS = 350;
const ALL = "ALL";

interface PaymentFiltersProps {
  /** Separadores de estado (não aparecem na fila "Por confirmar"). */
  showStatusTabs?: boolean;
  /** Origem e intervalo de datas (páginas de pagamentos; não no dashboard). */
  extended?: boolean;
}

/**
 * Filtros guardados no URL (partilháveis e mantidos ao recarregar):
 * ?status=PENDING&type=MONTHLY_DUE&method=CASH&origin=MEMBER&from=…&to=…&q=ana
 */
export function PaymentFilters({ showStatusTabs = true, extended = false }: PaymentFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const filters = parsePaymentFilters(Object.fromEntries(searchParams.entries()));
  const [searchTerm, setSearchTerm] = useState(filters.q ?? "");
  const debouncedSearch = useDebouncedValue(searchTerm, SEARCH_DEBOUNCE_MS);

  const updateFilters = (changes: Partial<Record<keyof Filters, string | undefined>>) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const query = params.toString();
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    });
  };

  // Aplica a pesquisa depois de o utilizador parar de escrever.
  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    if (trimmed !== (filters.q ?? "")) updateFilters({ q: trimmed || undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só reage à pesquisa
  }, [debouncedSearch]);

  const hasFilters = Boolean(
    (showStatusTabs && filters.status) ||
    filters.type ||
    filters.method ||
    filters.origin ||
    filters.from ||
    filters.to ||
    filters.q,
  );

  const clearFilters = () => {
    setSearchTerm("");
    updateFilters({
      ...(showStatusTabs ? { status: undefined } : {}),
      type: undefined,
      method: undefined,
      origin: undefined,
      from: undefined,
      to: undefined,
      q: undefined,
    });
  };

  return (
    <div className="space-y-3" data-pending={isPending || undefined}>
      {/* Separadores de estado */}
      {showStatusTabs && (
        <div
          role="tablist"
          aria-label="Estado do pagamento"
          className="flex w-fit flex-wrap gap-1 rounded-full bg-muted p-1"
        >
          {PAYMENT_STATUS_TABS.map((tab) => {
            const isActive = filters.status === tab.value;
            return (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => updateFilters({ status: tab.value })}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-foreground/70 hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Pesquisa + filtros */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-60 flex-1 sm:max-w-sm">
          <span className="sr-only">Pesquisar pagamentos</span>
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Pesquisar nome, nº, referência ou recibo"
            title="Nome do pagador, nº de associado, referência da operação ou nº de recibo"
            maxLength={100}
            className="h-10 w-full rounded-full border bg-card pr-4 pl-10 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
          />
        </label>

        <FilterDropdown
          label="Tipo"
          value={filters.type}
          options={PAYMENT_TYPE_FILTER_LABEL}
          onChange={(type) => updateFilters({ type })}
        />
        <FilterDropdown
          label="Método"
          value={filters.method}
          options={PAYMENT_METHOD_LABEL}
          onChange={(method) => updateFilters({ method })}
        />
        {extended && (
          <>
            <FilterDropdown
              label="Origem"
              value={filters.origin}
              options={PAYMENT_ORIGIN_LABEL}
              onChange={(origin) => updateFilters({ origin })}
            />
            <DateFilter label="De" value={filters.from} onChange={(from) => updateFilters({ from })} />
            <DateFilter label="Até" value={filters.to} onChange={(to) => updateFilters({ to })} />
          </>
        )}

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-brand-wine hover:bg-brand-wine/10"
          >
            <XIcon className="size-3.5" />
            Limpar filtros
          </button>
        )}
      </div>
    </div>
  );
}

function DateFilter({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}) {
  return (
    <label className="inline-flex h-10 items-center gap-2 rounded-xl border bg-card px-3 text-sm shadow-xs">
      <span className="text-muted-foreground">{label}</span>
      <input
        type="date"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value || undefined)}
        className="bg-transparent outline-none"
      />
    </label>
  );
}

interface FilterDropdownProps<T extends string> {
  label: string;
  value: T | undefined;
  options: Record<T, string>;
  onChange: (value: T | undefined) => void;
}

function FilterDropdown<T extends string>({ label, value, options, onChange }: FilterDropdownProps<T>) {
  const entries = Object.entries(options) as [T, string][];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex h-10 items-center gap-1.5 rounded-xl border bg-card px-3.5 text-sm font-medium shadow-xs transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          value && "border-primary/50 text-primary",
        )}
      >
        {value ? `${label}: ${options[value]}` : label}
        <ChevronDownIcon className="size-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-52">
        <DropdownMenuRadioGroup
          value={value ?? ALL}
          onValueChange={(next: string) => onChange(next === ALL ? undefined : (next as T))}
        >
          <DropdownMenuRadioItem value={ALL}>Todos</DropdownMenuRadioItem>
          {entries.map(([optionValue, optionLabel]) => (
            <DropdownMenuRadioItem key={optionValue} value={optionValue}>
              {optionLabel}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function PaymentFiltersSkeleton() {
  return (
    <div className="space-y-3" aria-hidden>
      <div className="h-9 w-80 max-w-full animate-pulse rounded-full bg-muted" />
      <div className="h-10 w-full max-w-xl animate-pulse rounded-full bg-muted" />
    </div>
  );
}
