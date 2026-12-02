"use client";

import { CheckCircle2Icon, ClockIcon, CopyIcon, PaperclipIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { CONTROL_CLASS, FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { PAYMENT_METHOD_LABEL } from "@/features/payments/constants";
import type { PaymentMethod } from "@/features/payments/schemas/payment.schema";
import { firstErrors } from "@/lib/actions/action-result";
import { formatDateTime, formatKz } from "@/lib/format";
import { cn } from "@/lib/utils";
import { submitTicketProof } from "../../actions/portal-ticket-actions";
import type { ReservationInfo } from "../../schemas/activity.schema";

interface ReservationPayFormProps {
  info: ReservationInfo;
  today: string;
  /** Data mínima (N dias atrás). */
  minDate: string;
}

/** UC-15 passo 5–6 — instruções de pagamento da reserva e comprovativo (ECR-23). */
export function ReservationPayForm({ info, today, minDate }: ReservationPayFormProps) {
  const { payment } = info;
  const [method, setMethod] = useState<PaymentMethod>(info.methods[0]);
  const [paidAt, setPaidAt] = useState(today);
  const [reference, setReference] = useState(info.suggestedReference);
  const [notes, setNotes] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<{ warning: string | null } | null>(null);
  const [isSaving, startTransition] = useTransition();
  const router = useRouter();
  const maxMb = Math.round(info.maxProofBytes / (1024 * 1024));

  const copy = (text: string) =>
    navigator.clipboard.writeText(text.replace(/\s/g, "")).then(
      () => toast.success("Copiado."),
      () => toast.error("Não foi possível copiar."),
    );

  const submit = () => {
    const local: Record<string, string> = {};
    if (!reference.trim()) local.reference = "Indique a referência da operação.";
    if (!proof) local.proof = "Anexe o comprovativo (PDF ou fotografia).";
    else if (proof.size > info.maxProofBytes) local.proof = `O comprovativo não pode ter mais de ${maxMb} MB.`;
    if (!paidAt || paidAt > today || paidAt < minDate) {
      local.paidAt = `A data não pode ser futura nem ter mais de ${info.maxAgeDays} dias.`;
    }
    setErrors(local);
    if (Object.keys(local).length > 0 || !proof) return;

    const form = new FormData();
    form.set(
      "data",
      JSON.stringify({ method, paidAt, reference: reference.trim(), notes: notes.trim() || null }),
    );
    form.set("proof", proof);
    startTransition(async () => {
      const result = await submitTicketProof(payment.id, form);
      if (result.error) {
        const fields = firstErrors(result.error);
        setErrors(fields);
        if (Object.keys(fields).length === 0) toast.error(result.error.message);
        if (["RESERVATION_EXPIRED", "PAYMENT_ALREADY_PROCESSED", "INVALID_PAYMENT_TRANSITION"].includes(result.error.code)) {
          router.push(ROUTES.portal.tickets);
        }
        return;
      }
      setDone({ warning: result.data.warning });
    });
  };

  if (done) {
    return (
      <div className="space-y-4 rounded-2xl border bg-card p-6 text-center shadow-xs">
        <CheckCircle2Icon className="mx-auto size-10 text-success" />
        <h2 className="text-lg font-bold">Comprovativo submetido</h2>
        <p className="text-sm text-muted-foreground">
          A reserva já não expira. Quando a LADHA confirmar o pagamento, os ingressos e o recibo ficam disponíveis em
          &quot;Os meus ingressos&quot; e recebe um email.
        </p>
        {done.warning && <p className="rounded-xl bg-warning/10 p-3 text-sm">{done.warning}</p>}
        <Link
          href={ROUTES.portal.tickets}
          className="inline-flex h-10 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
        >
          Ver os meus ingressos
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="space-y-3 rounded-2xl border bg-card p-4 text-sm shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">Total a pagar</p>
            <p className="text-2xl font-bold tabular-nums">{formatKz(payment.total)}</p>
            <p className="text-muted-foreground">
              {payment.lines.map((line) => `${line.quantity ?? 1}× ${line.ticketTypeName ?? line.description}`).join(", ")}
            </p>
          </div>
        </div>
        {payment.reservationExpiresAt && (
          <p className="flex items-center gap-2 rounded-xl bg-warning/10 p-3 font-medium">
            <ClockIcon className="size-4 shrink-0 text-warning" />A sua reserva expira a{" "}
            {formatDateTime(payment.reservationExpiresAt)}.
          </p>
        )}
        <p className="text-muted-foreground">{info.paymentInstructions}</p>
        {info.bankAccounts.map((account) => (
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
        {info.multicaixaExpressNumber && (
          <p>
            Multicaixa Express: <span className="font-mono font-semibold">{info.multicaixaExpressNumber}</span>
          </p>
        )}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3">
          <span className="min-w-0">
            Descritivo da transferência:{" "}
            <span className="font-mono font-semibold break-all">{info.suggestedReference}</span>
          </span>
          <button
            type="button"
            onClick={() => copy(info.suggestedReference)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium hover:bg-muted"
          >
            <CopyIcon className="size-3.5" /> Copiar
          </button>
        </div>
      </section>

      <form
        className="space-y-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="space-y-4 rounded-2xl border bg-card p-4 shadow-xs">
          <h2 className="font-bold">Já paguei — enviar o comprovativo</h2>
          <FormField id="res-method" label="Método" required error={errors.method}>
            <select
              id="res-method"
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className={CONTROL_CLASS}
            >
              {info.methods.map((m) => (
                <option key={m} value={m}>
                  {PAYMENT_METHOD_LABEL[m]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="res-date" label="Data do pagamento" required error={errors.paidAt}>
            <input
              id="res-date"
              type="date"
              value={paidAt}
              min={minDate}
              max={today}
              onChange={(e) => setPaidAt(e.target.value)}
              className={CONTROL_CLASS}
              aria-invalid={errors.paidAt ? true : undefined}
            />
          </FormField>
          <FormField id="res-reference" label="Referência da operação" required error={errors.reference}>
            <input
              id="res-reference"
              value={reference}
              maxLength={100}
              onChange={(e) => setReference(e.target.value)}
              className={CONTROL_CLASS}
              aria-invalid={errors.reference ? true : undefined}
            />
          </FormField>
          <FormField
            id="res-proof"
            label="Comprovativo"
            required
            error={errors.proof}
            hint={`PDF, JPG ou PNG até ${maxMb} MB. No telemóvel pode tirar uma fotografia.`}
          >
            <label
              htmlFor="res-proof"
              className={cn(CONTROL_CLASS, "flex h-12 cursor-pointer items-center gap-2 text-muted-foreground")}
            >
              <PaperclipIcon className="size-4" />
              <span className="truncate">{proof ? proof.name : "Escolher ficheiro ou tirar fotografia…"}</span>
            </label>
            <input
              id="res-proof"
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              className="sr-only"
              onChange={(e) => setProof(e.target.files?.[0] ?? null)}
            />
          </FormField>
          <FormField id="res-notes" label="Observações" error={errors.notes}>
            <textarea
              id="res-notes"
              value={notes}
              rows={2}
              maxLength={500}
              onChange={(e) => setNotes(e.target.value)}
              className={cn(CONTROL_CLASS, "h-auto py-2")}
            />
          </FormField>
        </div>
        <Button type="submit" className="h-11 w-full rounded-full" disabled={isSaving}>
          {isSaving ? "A submeter…" : "Submeter para confirmação"}
        </Button>
      </form>
    </div>
  );
}
