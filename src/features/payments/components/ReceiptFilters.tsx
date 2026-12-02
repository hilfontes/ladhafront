"use client";

import { DownloadIcon, SearchIcon, XIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { CONTROL_CLASS } from "@/components/forms/FormField";
import { ROUTES } from "@/constants/routes";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";
import { PAYMENT_METHOD_LABEL, PAYMENT_TYPE_FILTER_LABEL, RECEIPT_STATUS_LABEL } from "../constants";
import { parseReceiptFilters, receiptApiQuery, type ReceiptFilters as Filters } from "../schemas/payment.schema";

/** ECR-15 — filtros dos recibos (no URL) e exportação CSV da lista filtrada. */
export function ReceiptFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const filters = parseReceiptFilters(Object.fromEntries(searchParams.entries()));
  const [searchTerm, setSearchTerm] = useState(filters.q ?? "");
  const debouncedSearch = useDebouncedValue(searchTerm, 350);

  const update = (changes: Partial<Record<keyof Filters, string | undefined>>) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const query = params.toString();
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  };

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    if (trimmed !== (filters.q ?? "")) update({ q: trimmed || undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só reage à pesquisa
  }, [debouncedSearch]);

  const exportQuery = new URLSearchParams(
    Object.entries(receiptApiQuery(filters)).filter((entry): entry is [string, string] => Boolean(entry[1])),
  ).toString();
  const hasFilters = Object.values(receiptApiQuery(filters)).some(Boolean);

  const select = (key: keyof Filters, label: string, options: Record<string, string>) => (
    <label className="w-full sm:w-44">
      <span className="sr-only">{label}</span>
      <select
        value={(filters[key] as string | undefined) ?? ""}
        onChange={(event) => update({ [key]: event.target.value || undefined })}
        className={CONTROL_CLASS}
      >
        <option value="">{label}: todos</option>
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="flex flex-wrap items-center gap-2" data-pending={isPending || undefined}>
      <label className="relative min-w-60 flex-1 sm:max-w-sm">
        <span className="sr-only">Pesquisar recibos</span>
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Nº do recibo, nome ou nº do associado"
          maxLength={100}
          className="h-10 w-full rounded-full border bg-card pr-4 pl-10 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
        />
      </label>
      {select("status", "Estado", RECEIPT_STATUS_LABEL)}
      {select("type", "Tipo", PAYMENT_TYPE_FILTER_LABEL)}
      {select("method", "Método", PAYMENT_METHOD_LABEL)}
      <label className="inline-flex h-10 items-center gap-2 rounded-xl border bg-card px-3 text-sm shadow-xs">
        <span className="text-muted-foreground">De</span>
        <input
          type="date"
          value={filters.from ?? ""}
          onChange={(event) => update({ from: event.target.value || undefined })}
          className="bg-transparent outline-none"
        />
      </label>
      <label className="inline-flex h-10 items-center gap-2 rounded-xl border bg-card px-3 text-sm shadow-xs">
        <span className="text-muted-foreground">Até</span>
        <input
          type="date"
          value={filters.to ?? ""}
          onChange={(event) => update({ to: event.target.value || undefined })}
          className="bg-transparent outline-none"
        />
      </label>
      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setSearchTerm("");
            update({ status: undefined, type: undefined, method: undefined, from: undefined, to: undefined, q: undefined });
          }}
          className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-brand-wine hover:bg-brand-wine/10"
        >
          <XIcon className="size-3.5" /> Limpar filtros
        </button>
      )}
      <a
        href={`${ROUTES.payments.receiptsExport}${exportQuery ? `?${exportQuery}` : ""}`}
        className={cn(
          "ml-auto inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors hover:bg-muted",
        )}
      >
        <DownloadIcon className="size-4" /> Exportar CSV
      </a>
    </div>
  );
}
