"use client";

import { SearchIcon, SlidersHorizontalIcon, XIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { CONTROL_CLASS } from "@/components/forms/FormField";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";
import {
  CAUSE_LINK_LABEL,
  CLINICAL_SEVERITY_LABEL,
  DUES_STATUS_LABEL,
  MEMBER_STATUS_LABEL,
  OCCUPATION_LABEL,
} from "../constants";
import { parseMemberFilters, type MemberFilters } from "../schemas/member-filters.schema";
import type { Province } from "../schemas/member.schema";

type FilterKey = Exclude<keyof MemberFilters, "page">;

interface MembersFiltersProps {
  provinces: Province[];
}

/** Pesquisa e filtros do UC-02, guardados no URL (partilháveis). */
export function MembersFilters({ provinces }: MembersFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const filters = parseMemberFilters(Object.fromEntries(searchParams.entries()));
  const [search, setSearch] = useState(filters.q ?? "");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [showMore, setShowMore] = useState(
    Boolean(filters.occupation || filters.cause || filters.severity || filters.province || filters.from || filters.to),
  );

  const update = (changes: Partial<Record<FilterKey, string | undefined>>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete("page"); // novos filtros → primeira página
    const query = params.toString();
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  };

  useEffect(() => {
    const term = debouncedSearch.trim();
    if (term !== (filters.q ?? "")) update({ q: term || undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só reage à pesquisa
  }, [debouncedSearch]);

  const municipalities = provinces.find((p) => p.id === filters.province)?.municipalities ?? [];
  const hasFilters = Object.entries(filters).some(([key, value]) => key !== "page" && value !== undefined);

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs" data-pending={isPending || undefined}>
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Pesquisar associados</span>
          <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nº, nome, email, telefone ou BI"
            maxLength={100}
            className={cn(CONTROL_CLASS, "rounded-full pl-10")}
          />
        </label>
        <FilterSelect label="Estado" value={filters.status} options={MEMBER_STATUS_LABEL} onChange={(v) => update({ status: v })} />
        <FilterSelect label="Quotas" value={filters.dues} options={DUES_STATUS_LABEL} onChange={(v) => update({ dues: v })} />
        <button
          type="button"
          onClick={() => setShowMore((v) => !v)}
          aria-expanded={showMore}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium hover:bg-muted"
        >
          <SlidersHorizontalIcon className="size-4" />
          Mais filtros
        </button>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              startTransition(() => router.replace(pathname, { scroll: false }));
            }}
            className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-brand-wine hover:bg-brand-wine/10"
          >
            <XIcon className="size-3.5" /> Limpar filtros
          </button>
        )}
      </div>

      {showMore && (
        <div className="grid gap-3 border-t pt-3 sm:grid-cols-2 lg:grid-cols-3">
          <FilterSelect
            label="Situação profissional"
            value={filters.occupation}
            options={OCCUPATION_LABEL}
            onChange={(v) => update({ occupation: v })}
            block
          />
          <FilterSelect
            label="Ligação à causa"
            value={filters.cause}
            options={CAUSE_LINK_LABEL}
            onChange={(v) => update({ cause: v })}
            block
          />
          <FilterSelect
            label="Classificação clínica (hemofilia)"
            value={filters.severity}
            options={CLINICAL_SEVERITY_LABEL}
            onChange={(v) => update({ severity: v })}
            block
          />
          <div className="grid grid-cols-2 gap-2">
            <FilterSelect
              label="Província"
              value={filters.province ? String(filters.province) : undefined}
              options={Object.fromEntries(provinces.map((p) => [String(p.id), p.name]))}
              onChange={(v) => update({ province: v, municipality: undefined })}
              block
            />
            <FilterSelect
              label="Município"
              value={filters.municipality ? String(filters.municipality) : undefined}
              options={Object.fromEntries(municipalities.map((m) => [String(m.id), m.name]))}
              onChange={(v) => update({ municipality: v })}
              disabled={municipalities.length === 0}
              block
            />
          </div>
          <div className="grid grid-cols-2 gap-2 lg:col-span-1">
            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              Admitido desde
              <input type="date" value={filters.from ?? ""} onChange={(e) => update({ from: e.target.value || undefined })} className={CONTROL_CLASS} />
            </label>
            <label className="space-y-1 text-xs font-medium text-muted-foreground">
              Até
              <input type="date" value={filters.to ?? ""} onChange={(e) => update({ to: e.target.value || undefined })} className={CONTROL_CLASS} />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

interface FilterSelectProps {
  label: string;
  value: string | undefined;
  options: Record<string, string>;
  onChange: (value: string | undefined) => void;
  disabled?: boolean;
  block?: boolean;
}

function FilterSelect({ label, value, options, onChange, disabled, block }: FilterSelectProps) {
  const select = (
    <select
      aria-label={label}
      value={value ?? ""}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value || undefined)}
      className={cn(CONTROL_CLASS, !block && "w-auto min-w-36", value && "border-primary/50 text-primary")}
    >
      <option value="">{block ? "Todos" : label}</option>
      {Object.entries(options).map(([optionValue, optionLabel]) => (
        <option key={optionValue} value={optionValue}>
          {optionLabel}
        </option>
      ))}
    </select>
  );
  if (!block) return select;
  return (
    <label className="space-y-1 text-xs font-medium text-muted-foreground">
      {label}
      {select}
    </label>
  );
}
