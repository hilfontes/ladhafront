"use client";

import { SearchIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";

import { ROUTES } from "@/constants/routes";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatMemberNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { type MemberHit, searchMembersForPayment } from "../actions/payment-actions";

const STATUS: Record<MemberHit["status"], string> = { ACTIVE: "Activo", SUSPENDED: "Suspenso", INACTIVE: "Inactivo" };

/** UC-08 passo 2 — escolher o associado (nº, nome ou telefone). */
export function MemberPicker() {
  const [term, setTerm] = useState("");
  const debounced = useDebouncedValue(term, 300);
  const [hits, setHits] = useState<MemberHit[]>([]);
  const [isSearching, startTransition] = useTransition();

  const query = debounced.trim();
  useEffect(() => {
    // Só a partir de 2 caracteres (e nunca no primeiro render: React #441).
    if (query.length < 2) return;
    startTransition(async () => {
      setHits(await searchMembersForPayment(query));
    });
  }, [query]);
  const visibleHits = term.trim().length >= 2 ? hits : [];

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-5 shadow-xs">
      <label className="relative block">
        <span className="mb-1.5 block text-sm font-medium">Associado</span>
        <SearchIcon aria-hidden className="pointer-events-none absolute bottom-3 left-3.5 size-4 text-muted-foreground" />
        <input
          type="search"
          autoFocus
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Nº, nome ou telefone do associado"
          className="h-10 w-full rounded-full border bg-card pr-4 pl-10 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
        />
      </label>
      <ul className={cn("divide-y rounded-xl border", visibleHits.length === 0 && "hidden")} aria-busy={isSearching}>
        {visibleHits.map((hit) => {
          const disabled = hit.status === "INACTIVE";
          return (
            <li key={hit.id}>
              {disabled ? (
                <span className="flex items-center justify-between px-4 py-2.5 text-sm text-muted-foreground">
                  <span>
                    {hit.fullName} · Nº {formatMemberNumber(hit.memberNumber)}
                  </span>
                  <span className="text-xs">Inactivo — não pode pagar</span>
                </span>
              ) : (
                <Link
                  href={ROUTES.payments.newFor(hit.id)}
                  className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-muted"
                >
                  <span className="font-medium">
                    {hit.fullName} <span className="font-normal text-muted-foreground">· Nº {formatMemberNumber(hit.memberNumber)}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">{STATUS[hit.status]}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      {query.length >= 2 && !isSearching && visibleHits.length === 0 && (
        <p className="text-sm text-muted-foreground">Nenhum associado encontrado.</p>
      )}
      <p className="text-xs text-muted-foreground">Os ingressos vendem-se nas actividades (UC-14), não aqui.</p>
    </div>
  );
}
