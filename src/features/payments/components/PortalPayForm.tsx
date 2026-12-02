"use client";

import { CheckCircle2Icon, CopyIcon, PaperclipIcon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { CONTROL_CLASS, FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { firstErrors } from "@/lib/actions/action-result";
import { formatKz } from "@/lib/format";
import { cn } from "@/lib/utils";
import { quoteMyPayment, submitMyPayment } from "../actions/portal-actions";
import { MAX_PROOF_BYTES, PAYMENT_METHOD_LABEL } from "../constants";
import type { BillingOverview, PaymentMethod, PaymentQuote, PaymentSelection } from "../schemas/payment.schema";
import { DuesSelector, QuoteSummary, useDuesQuote } from "./DuesSelector";

export interface ResubmitDefaults {
  paymentId: string;
  selection: PaymentSelection;
  method: PaymentMethod;
  reference: string;
  notes: string;
}

interface PortalPayFormProps {
  billing: BillingOverview;
  initialSelection: PaymentSelection;
  initialQuote: PaymentQuote | null;
  today: string;
  /** Data mínima (90 dias atrás). */
  minDate: string;
  resubmit: ResubmitDefaults | null;
}

const STEPS = ["O que pagar", "Instruções", "Comprovativo"] as const;

/** UC-09 — Pagar quotas (ECR-11): o que pagar → instruções → dados e comprovativo. */
export function PortalPayForm({ billing, initialSelection, initialQuote, today, minDate, resubmit }: PortalPayFormProps) {
  const [step, setStep] = useState(0);
  const { selection, change, quote, quoteErrors, isQuoting } = useDuesQuote(initialSelection, initialQuote, (next) =>
    quoteMyPayment(next),
  );
  const [method, setMethod] = useState<PaymentMethod>(resubmit?.method ?? billing.methods[0]);
  const [paidAt, setPaidAt] = useState(today);
  const [reference, setReference] = useState(resubmit?.reference ?? "");
  const [notes, setNotes] = useState(resubmit?.notes ?? "");
  const [proof, setProof] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<{ warning: string | null } | null>(null);
  const [isSaving, startTransition] = useTransition();

  const copy = (text: string) =>
    navigator.clipboard.writeText(text.replace(/\s/g, "")).then(
      () => toast.success("Copiado."),
      () => toast.error("Não foi possível copiar."),
    );

  const submit = () => {
    const local: Record<string, string> = {};
    if (!reference.trim()) local.reference = "Indique a referência da operação.";
    if (!proof) local.proof = "Anexe o comprovativo (PDF ou fotografia).";
    else if (proof.size > MAX_PROOF_BYTES) local.proof = "O comprovativo não pode ter mais de 5 MB.";
    if (!paidAt || paidAt > today || paidAt < minDate) local.paidAt = "A data não pode ser futura nem ter mais de 90 dias.";
    setErrors(local);
    if (Object.keys(local).length > 0 || !quote || !proof) return;

    const form = new FormData();
    form.set(
      "data",
      JSON.stringify({
        ...selection,
        method,
        paidAt,
        reference: reference.trim(),
        notes: notes.trim() || null,
        expectedTotal: quote.total,
        ...(resubmit ? { resubmissionOf: resubmit.paymentId } : {}),
      }),
    );
    form.set("proof", proof);
    startTransition(async () => {
      const result = await submitMyPayment(form);
      if (result.error) {
        const fields = firstErrors(result.error);
        setErrors(fields);
        if (Object.keys(fields).length === 0) toast.error(result.error.message);
        if (fields.periodicity || fields.includeJoiningFee || fields.items) setStep(0);
        return;
      }
      setDone({ warning: result.data.warning });
    });
  };

  if (done) {
    return (
      <div className="space-y-4 rounded-2xl border bg-card p-6 text-center shadow-xs">
        <CheckCircle2Icon className="mx-auto size-10 text-success" />
        <h2 className="text-lg font-bold">Pagamento submetido</h2>
        <p className="text-sm text-muted-foreground">
          Será notificado por email assim que a LADHA confirmar. O recibo ficará disponível após a confirmação.
        </p>
        {done.warning && <p className="rounded-xl bg-warning/10 p-3 text-sm">{done.warning}</p>}
        <Link
          href={ROUTES.portal.payments}
          className="inline-flex h-10 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
        >
          Ver os meus pagamentos
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <ol className="grid grid-cols-3 gap-2 text-xs font-semibold" aria-label="Passos">
        {STEPS.map((label, index) => (
          <li
            key={label}
            aria-current={index === step ? "step" : undefined}
            className={cn(
              "rounded-full px-2 py-1.5 text-center",
              index === step ? "bg-primary text-primary-foreground" : index < step ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
            )}
          >
            {index + 1}. {label}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="space-y-4">
          <div className="rounded-2xl border bg-card p-4 shadow-xs">
            <DuesSelector billing={billing} selection={selection} onChange={change} errors={{ ...quoteErrors, ...errors }} />
          </div>
          <QuoteSummary quote={quote} isQuoting={isQuoting} />
          <Button className="h-11 w-full rounded-full" disabled={!quote || isQuoting} onClick={() => setStep(1)}>
            Continuar
          </Button>
        </div>
      )}

      {step === 1 && quote && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-2xl border bg-card p-4 text-sm shadow-xs">
            <p className="text-base font-bold">Pague {formatKz(quote.total)}</p>
            <p className="text-muted-foreground">{billing.paymentInstructions}</p>
            {billing.bankAccounts.map((account) => (
              <div key={account.id} className="rounded-xl bg-muted/50 p-3">
                <p className="font-semibold">{account.bank}</p>
                <p className="text-xs text-muted-foreground">{account.holder}</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="font-mono text-sm break-all">{account.iban}</span>
                  <button
                    type="button"
                    onClick={() => copy(account.iban)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium hover:bg-muted"
                  >
                    <CopyIcon className="size-3.5" /> Copiar IBAN
                  </button>
                </div>
              </div>
            ))}
            {billing.multicaixaExpressNumber && (
              <p>
                Multicaixa Express: <span className="font-mono font-semibold">{billing.multicaixaExpressNumber}</span>
              </p>
            )}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3">
              <span>
                Descritivo da transferência: <span className="font-mono font-semibold">{billing.suggestedReference}</span>
              </span>
              <button
                type="button"
                onClick={() => copy(billing.suggestedReference)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium hover:bg-muted"
              >
                <CopyIcon className="size-3.5" /> Copiar
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-11 rounded-full" onClick={() => setStep(0)}>
              Voltar
            </Button>
            <Button className="h-11 rounded-full" onClick={() => setStep(2)}>
              Já paguei
            </Button>
          </div>
        </div>
      )}

      {step === 2 && quote && (
        <form
          className="space-y-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className="space-y-4 rounded-2xl border bg-card p-4 shadow-xs">
            <p className="text-sm">
              {quote.periodLabel ?? "Jóia"} · <span className="font-semibold">{formatKz(quote.total)}</span>
            </p>
            <FormField id="my-method" label="Método" required error={errors.method}>
              <select
                id="my-method"
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className={CONTROL_CLASS}
              >
                {billing.methods.map((m) => (
                  <option key={m} value={m}>
                    {PAYMENT_METHOD_LABEL[m]}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="my-date" label="Data do pagamento" required error={errors.paidAt}>
              <input
                id="my-date"
                type="date"
                value={paidAt}
                min={minDate}
                max={today}
                onChange={(e) => setPaidAt(e.target.value)}
                className={CONTROL_CLASS}
                aria-invalid={errors.paidAt ? true : undefined}
              />
            </FormField>
            <FormField id="my-reference" label="Referência da operação" required error={errors.reference}>
              <input
                id="my-reference"
                value={reference}
                maxLength={100}
                onChange={(e) => setReference(e.target.value)}
                className={CONTROL_CLASS}
                aria-invalid={errors.reference ? true : undefined}
              />
            </FormField>
            <FormField
              id="my-proof"
              label="Comprovativo"
              required
              error={errors.proof}
              hint="PDF, JPG ou PNG até 5 MB. No telemóvel pode tirar uma fotografia."
            >
              <label
                htmlFor="my-proof"
                className={cn(CONTROL_CLASS, "flex h-12 cursor-pointer items-center gap-2 text-muted-foreground")}
              >
                <PaperclipIcon className="size-4" />
                <span className="truncate">{proof ? proof.name : "Escolher ficheiro ou tirar fotografia…"}</span>
              </label>
              <input
                id="my-proof"
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                className="sr-only"
                onChange={(e) => setProof(e.target.files?.[0] ?? null)}
              />
            </FormField>
            <FormField id="my-notes" label="Observações" error={errors.notes}>
              <textarea
                id="my-notes"
                value={notes}
                rows={2}
                maxLength={500}
                onChange={(e) => setNotes(e.target.value)}
                className={cn(CONTROL_CLASS, "h-auto py-2")}
              />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" className="h-11 rounded-full" onClick={() => setStep(1)}>
              Voltar
            </Button>
            <Button type="submit" className="h-11 rounded-full" disabled={isSaving}>
              {isSaving ? "A submeter…" : "Submeter para confirmação"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
