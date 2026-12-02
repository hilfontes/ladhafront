"use client";

import { CircleAlertIcon, PaperclipIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { CONTROL_CLASS, describedBy, FormField, FormSection } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { firstErrors } from "@/lib/actions/action-result";
import { formatKz, formatLongDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { quotePayment, registerPayment } from "../actions/payment-actions";
import { BANK_METHODS, MAX_PROOF_BYTES, PAYMENT_METHOD_LABEL } from "../constants";
import type { BillingOverview, PaymentMethod, PaymentQuote } from "../schemas/payment.schema";
import { DuesSelector, QuoteSummary, useDuesQuote } from "./DuesSelector";
import { defaultSelection } from "../utils/payment-display";

interface RegisterPaymentFormProps {
  billing: BillingOverview;
  initialQuote: PaymentQuote | null;
  /** Hoje em Luanda (AAAA-MM-DD), calculado no servidor. */
  today: string;
}

/** UC-08 — Registar pagamento (ECR-10). */
export function RegisterPaymentForm({ billing, initialQuote, today }: RegisterPaymentFormProps) {
  const memberId = billing.payer.id;
  const { selection, change, quote, quoteErrors, isQuoting } = useDuesQuote(
    defaultSelection(billing),
    initialQuote,
    (next) => quotePayment({ ...next, memberId }),
  );
  const [method, setMethod] = useState<PaymentMethod>(billing.methods.includes("CASH") ? "CASH" : billing.methods[0]);
  const [paidAt, setPaidAt] = useState(today);
  const [reference, setReference] = useState("");
  const [accountId, setAccountId] = useState(billing.bankAccounts[0]?.id ?? "");
  const [notes, setNotes] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, startTransition] = useTransition();
  const router = useRouter();

  const needsAccount = BANK_METHODS.includes(method);

  const submit = (confirmNow: boolean) => {
    const local: Record<string, string> = {};
    if (!quote) local.items = quoteErrors.items ?? "Escolha o que vai pagar.";
    if (method !== "CASH" && !reference.trim()) local.reference = "Indique a referência ou o nº do comprovativo.";
    if (needsAccount && !accountId) local.destinationAccountId = "Indique a conta da LADHA onde o valor entrou.";
    if (!paidAt || paidAt > today) local.paidAt = "A data do pagamento não pode ser futura.";
    if (proof && proof.size > MAX_PROOF_BYTES) local.proof = "O comprovativo não pode ter mais de 5 MB.";
    setErrors(local);
    if (Object.keys(local).length > 0 || !quote) return;

    const form = new FormData();
    form.set(
      "data",
      JSON.stringify({
        memberId,
        ...selection,
        method,
        paidAt,
        reference: reference.trim() || null,
        destinationAccountId: needsAccount ? accountId : null,
        notes: notes.trim() || null,
        expectedTotal: quote.total,
        confirmNow,
      }),
    );
    if (proof) form.set("proof", proof);

    startTransition(async () => {
      const result = await registerPayment(form);
      if (result.error) {
        const fields = firstErrors(result.error);
        setErrors(fields);
        if (Object.keys(fields).length === 0) toast.error(result.error.message);
        if (result.error.code === "PAYMENT_QUOTE_CHANGED" || result.error.code === "PAYMENT_ITEMS_UNAVAILABLE") {
          router.refresh();
        }
        return;
      }
      if (result.data.warning) toast.warning(result.data.warning, { duration: 10_000 });
      toast.success(
        result.data.status === "CONFIRMED"
          ? "Pagamento registado e confirmado — recibo emitido."
          : "Pagamento registado. Fica por confirmar (UC-10).",
      );
      router.push(ROUTES.payments.detail(result.data.id));
    });
  };

  if (!billing.canPay) {
    return (
      <p role="alert" className="flex gap-2 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm">
        <CircleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" />
        {billing.cannotPayReason}
      </p>
    );
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit(false);
      }}
      noValidate
    >
      {billing.pendingPayments.length > 0 && (
        <div role="status" className="space-y-1 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm">
          {billing.pendingPayments.map((pending) => (
            <p key={pending.id} className="flex flex-wrap items-center gap-1.5">
              <CircleAlertIcon className="size-4 text-warning" />
              Existe um pagamento {pending.origin === "MEMBER" ? "submetido pelo associado" : "registado"} em{" "}
              {formatLongDate(pending.submittedAt)} a aguardar confirmação ({pending.description},{" "}
              {formatKz(pending.total)}).
              <Link href={ROUTES.payments.detail(pending.id)} className="font-semibold text-primary hover:underline">
                Abrir para confirmar
              </Link>
            </p>
          ))}
          <p className="text-xs text-muted-foreground">O cálculo abaixo começa no mês em aberto a seguir.</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <FormSection letter="1" title="O que vai pagar">
          <DuesSelector billing={billing} selection={selection} onChange={change} errors={{ ...quoteErrors, ...errors }} />
        </FormSection>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <QuoteSummary quote={quote} isQuoting={isQuoting} />
        </div>
      </div>

      <FormSection letter="2" title="Dados do pagamento" description="Confronte com o extracto bancário ou o dinheiro recebido.">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="pay-method" label="Método de pagamento" required error={errors.method}>
            <select
              id="pay-method"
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
          <FormField id="pay-date" label="Data do pagamento" required error={errors.paidAt}>
            <input
              id="pay-date"
              type="date"
              value={paidAt}
              max={today}
              onChange={(e) => setPaidAt(e.target.value)}
              aria-invalid={errors.paidAt ? true : undefined}
              aria-describedby={describedBy("pay-date", { error: errors.paidAt })}
              className={CONTROL_CLASS}
            />
          </FormField>
          <FormField
            id="pay-reference"
            label="Referência / nº do comprovativo"
            required={method !== "CASH"}
            error={errors.reference}
            hint={method === "CASH" ? "Opcional em numerário" : "Ex.: nº da operação bancária"}
          >
            <input
              id="pay-reference"
              value={reference}
              maxLength={100}
              onChange={(e) => setReference(e.target.value)}
              aria-invalid={errors.reference ? true : undefined}
              aria-describedby={describedBy("pay-reference", { error: errors.reference, hint: true })}
              className={CONTROL_CLASS}
            />
          </FormField>
          {needsAccount && (
            <FormField id="pay-account" label="Conta de destino" required error={errors.destinationAccountId}>
              <select
                id="pay-account"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                aria-invalid={errors.destinationAccountId ? true : undefined}
                className={CONTROL_CLASS}
              >
                <option value="">Escolha…</option>
                {billing.bankAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.bank} — {account.iban}
                  </option>
                ))}
              </select>
            </FormField>
          )}
          <FormField
            id="pay-proof"
            label="Comprovativo"
            error={errors.proof}
            hint="PDF, JPG ou PNG até 5 MB (opcional)"
            className="sm:col-span-2"
          >
            <label
              htmlFor="pay-proof"
              className={cn(CONTROL_CLASS, "flex cursor-pointer items-center gap-2 text-muted-foreground")}
            >
              <PaperclipIcon className="size-4" />
              <span className="truncate">{proof ? proof.name : "Escolher ficheiro…"}</span>
            </label>
            <input
              id="pay-proof"
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              className="sr-only"
              onChange={(e) => setProof(e.target.files?.[0] ?? null)}
            />
          </FormField>
          <FormField
            id="pay-notes"
            label="Observações"
            error={errors.notes}
            hint="Ex.: valor pago a mais, a tratar fora do sistema (pagamentos parciais não são aceites)"
            className="sm:col-span-2"
          >
            <textarea
              id="pay-notes"
              value={notes}
              rows={2}
              maxLength={500}
              onChange={(e) => setNotes(e.target.value)}
              className={cn(CONTROL_CLASS, "h-auto py-2")}
            />
          </FormField>
        </div>
      </FormSection>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {errors.items && <p className="mr-auto text-sm font-medium text-destructive">{errors.items}</p>}
        <Button type="submit" variant="outline" className="h-10 rounded-full px-5" disabled={isSaving || isQuoting}>
          {isSaving ? "A registar…" : "Registar (por confirmar)"}
        </Button>
        {billing.canConfirmImmediately && (
          <Button
            type="button"
            className="h-10 rounded-full px-5"
            disabled={isSaving || isQuoting}
            onClick={() => submit(true)}
          >
            Registar e confirmar
          </Button>
        )}
      </div>
    </form>
  );
}
