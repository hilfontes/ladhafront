"use client";

import { CalendarRangeIcon, LoaderCircleIcon } from "lucide-react";
import { useRef, useState, useTransition } from "react";

import { CONTROL_CLASS } from "@/components/forms/FormField";
import type { ActionResult } from "@/lib/actions/action-result";
import { formatKz } from "@/lib/format";
import { cn } from "@/lib/utils";
import { monthLabel, PERIODICITY_LABEL } from "../constants";
import type { BillingOverview, PaymentPeriodicity, PaymentQuote, PaymentSelection } from "../schemas/payment.schema";

type Quoter = (selection: PaymentSelection) => Promise<ActionResult<PaymentQuote>>;

/**
 * Estado da selecção + cálculo no backend a cada alteração (UC-08 passo 5):
 * o valor mostrado é sempre o da API, nunca calculado no browser (RN-05).
 */
export function useDuesQuote(initial: PaymentSelection, initialQuote: PaymentQuote | null, quote: Quoter) {
  const [selection, setSelection] = useState(initial);
  const [result, setResult] = useState<{ quote: PaymentQuote | null; errors: Record<string, string> }>({
    quote: initialQuote,
    errors: {},
  });
  const [isQuoting, startTransition] = useTransition();
  const lastRequest = useRef(0);

  const change = (patch: Partial<PaymentSelection>) => {
    const next = { ...selection, ...patch };
    setSelection(next);
    const requestId = ++lastRequest.current;
    startTransition(async () => {
      const response = await quote(next);
      if (requestId !== lastRequest.current) return; // resposta antiga
      if (response.error) {
        const errors = Object.fromEntries(
          Object.entries(response.error.fieldErrors).map(([field, messages]) => [field, messages[0]]),
        );
        if (Object.keys(errors).length === 0) errors.items = response.error.message;
        setResult({ quote: null, errors });
      } else {
        setResult({ quote: response.data, errors: {} });
      }
    });
  };

  return { selection, change, quote: result.quote, quoteErrors: result.errors, isQuoting };
}

interface DuesSelectorProps {
  billing: BillingOverview;
  selection: PaymentSelection;
  onChange: (patch: Partial<PaymentSelection>) => void;
  errors: Record<string, string>;
}

/** "O que vai pagar": jóia (se por pagar) e periodicidade das quotas. */
export function DuesSelector({ billing, selection, onChange, errors }: DuesSelectorProps) {
  const feeDue = billing.dues.joiningFee === "DUE";
  const options: Array<{ value: PaymentPeriodicity | null; label: string; hint: string }> = [
    ...billing.periodicities.map((p) => ({
      value: p.periodicity,
      label: PERIODICITY_LABEL[p.periodicity],
      hint:
        p.periodicity === "CUSTOM"
          ? `1 a ${billing.customMaxMonths ?? 24} meses`
          : `${p.months} ${p.months === 1 ? "mês" : "meses"}${p.discountPercent > 0 ? ` · −${p.discountPercent}%` : ""}`,
    })),
    ...(feeDue ? [{ value: null, label: "Sem quotas", hint: "só a jóia" }] : []),
  ];

  return (
    <div className="space-y-4">
      {feeDue && (
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 has-checked:border-primary has-checked:bg-primary/5">
          <span className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={selection.includeJoiningFee}
              onChange={(e) => onChange({ includeJoiningFee: e.target.checked })}
              className="size-4 accent-primary"
            />
            <span>
              <span className="font-medium">Jóia de admissão</span>
              <span className="block text-xs text-muted-foreground">Paga uma única vez</span>
            </span>
          </span>
          <span className="font-semibold tabular-nums">{formatKz(billing.joiningFeeAmount)}</span>
        </label>
      )}
      {errors.includeJoiningFee && <p className="text-xs font-medium text-destructive">{errors.includeJoiningFee}</p>}

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Quotas</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {options.map((option) => (
            <label
              key={option.value ?? "none"}
              className="flex cursor-pointer flex-col rounded-xl border px-3 py-2.5 text-sm has-checked:border-primary has-checked:bg-primary/5"
            >
              <span className="flex items-center gap-2 font-medium">
                <input
                  type="radio"
                  name="periodicity"
                  checked={selection.periodicity === option.value}
                  onChange={() =>
                    onChange({
                      periodicity: option.value,
                      customMonths: option.value === "CUSTOM" ? (selection.customMonths ?? 2) : null,
                    })
                  }
                  className="accent-primary"
                />
                {option.label}
              </span>
              <span className="pl-6 text-xs text-muted-foreground">{option.hint}</span>
            </label>
          ))}
        </div>
        {selection.periodicity === "CUSTOM" && (
          <label className="mt-3 flex items-center gap-3 text-sm">
            Nº de meses
            <input
              type="number"
              min={1}
              max={billing.customMaxMonths ?? 24}
              value={selection.customMonths ?? ""}
              onChange={(e) => onChange({ customMonths: e.target.value ? Number(e.target.value) : null })}
              className={cn(CONTROL_CLASS, "w-24")}
            />
          </label>
        )}
        {(errors.periodicity || errors.customMonths || errors.items) && (
          <p role="alert" className="mt-2 text-xs font-medium text-destructive">
            {errors.periodicity ?? errors.customMonths ?? errors.items}
          </p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          Os meses cobertos são sempre os mais antigos em aberto
          {billing.nextOpenMonth ? `, a partir de ${monthLabel(billing.nextOpenMonth)}` : ""}. Pode pagar até{" "}
          {monthLabel(billing.lastPayableMonth)}.
        </p>
      </fieldset>
    </div>
  );
}

/** Resumo calculado: meses, valores, desconto e total. */
export function QuoteSummary({ quote, isQuoting }: { quote: PaymentQuote | null; isQuoting: boolean }) {
  return (
    <div className={cn("rounded-2xl border bg-muted/40 p-4 transition-opacity", isQuoting && "opacity-60")} aria-live="polite">
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
        {isQuoting ? <LoaderCircleIcon className="size-4 animate-spin" /> : <CalendarRangeIcon className="size-4" />}
        {quote?.periodLabel ?? (quote ? "Só a jóia" : "Resumo")}
      </p>
      {quote ? (
        <>
          <ul className="max-h-56 divide-y overflow-y-auto text-sm">
            {quote.lines.map((line, index) => (
              <li key={index} className="flex justify-between gap-4 py-1.5">
                <span>{line.description}</span>
                <span className="tabular-nums">{formatKz(line.amount)}</span>
              </li>
            ))}
          </ul>
          {quote.discount > 0 && (
            <p className="flex justify-between pt-1.5 text-sm text-muted-foreground">
              <span>Desconto ({quote.discountPercent}%)</span>
              <span className="tabular-nums">−{formatKz(quote.discount)}</span>
            </p>
          )}
          <p className="mt-2 flex justify-between border-t pt-2 text-lg font-bold">
            <span>Total a pagar</span>
            <span className="tabular-nums">{formatKz(quote.total)}</span>
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Escolha o que vai pagar para ver o valor.</p>
      )}
    </div>
  );
}
