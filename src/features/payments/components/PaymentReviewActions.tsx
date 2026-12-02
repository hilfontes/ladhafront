"use client";

import { BanIcon, CheckIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { CONTROL_CLASS, FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { firstErrors, type ActionError } from "@/lib/actions/action-result";
import { formatKz } from "@/lib/format";
import { cn } from "@/lib/utils";
import { confirmPayment, rejectPayment, voidPayment } from "../actions/payment-actions";
import { BANK_METHODS, monthLabel, REJECTION_REASON_LABEL } from "../constants";
import type { PaymentDetail, RejectionReason } from "../schemas/payment.schema";

const MIN_VOID_REASON = 20;

/** Erros por campo no formulário; os outros (409, 403…) em toast. */
function handleError(error: ActionError, setErrors: (errors: Record<string, string>) => void) {
  const fields = firstErrors(error);
  setErrors(fields);
  if (Object.keys(fields).length === 0) toast.error(error.message);
}

/** ECR-12a — acções do Administrador sobre o pagamento (UC-10, UC-11). */
export function PaymentReviewActions({ payment }: { payment: PaymentDetail }) {
  const { permissions } = payment;
  if (!permissions.canConfirm && !permissions.canReject && !permissions.canVoid) {
    return permissions.blockedReason ? <BlockedHint text={permissions.blockedReason} /> : null;
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {permissions.canConfirm && <ConfirmDialog payment={payment} />}
        {permissions.canReject && <RejectDialog payment={payment} />}
        {permissions.canVoid && <VoidDialog payment={payment} />}
      </div>
      {permissions.blockedReason && <BlockedHint text={permissions.blockedReason} />}
    </div>
  );
}

function BlockedHint({ text }: { text: string }) {
  return (
    <p className="flex gap-2 rounded-xl border border-warning/30 bg-warning/5 p-3 text-sm">
      <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" />
      {text}
    </p>
  );
}

/** UC-10 — Confirmar, com correcção opcional de data, referência e conta. */
function ConfirmDialog({ payment }: { payment: PaymentDetail }) {
  const [open, setOpen] = useState(false);
  const [paidAt, setPaidAt] = useState(payment.paidAt ?? "");
  const [reference, setReference] = useState(payment.reference ?? "");
  const [accountId, setAccountId] = useState(payment.destinationAccountId ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const needsAccount = payment.method !== null && BANK_METHODS.includes(payment.method);

  const submit = () =>
    startTransition(async () => {
      const result = await confirmPayment({
        id: payment.id,
        paidAt: payment.paidAt && paidAt !== payment.paidAt ? paidAt : undefined,
        reference: reference.trim() !== (payment.reference ?? "") ? reference.trim() || null : undefined,
        destinationAccountId: accountId !== (payment.destinationAccountId ?? "") ? accountId || null : undefined,
      });
      if (result.error) {
        handleError(result.error, setErrors);
        if (result.error.code === "PAYMENT_ALREADY_PROCESSED") {
          setOpen(false);
          router.refresh();
        }
        return;
      }
      toast.success(
        result.data.receiptNumber ? `Pagamento confirmado — recibo ${result.data.receiptNumber}.` : "Pagamento confirmado.",
      );
      setOpen(false);
      router.refresh();
    });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="rounded-full bg-success text-white hover:bg-success/85">
            <CheckIcon /> Confirmar
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Confirmar pagamento</DialogTitle>
          <DialogDescription>
            {formatKz(payment.total)} de {payment.payer.name}. A confirmação emite o recibo e não pode ser desfeita (só
            anulada). Pode corrigir a data, a referência ou a conta; o valor e as linhas não se alteram.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField id="confirm-paid-at" label="Data do pagamento" required error={errors.paidAt}>
            <input
              id="confirm-paid-at"
              type="date"
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
              className={CONTROL_CLASS}
              aria-invalid={errors.paidAt ? true : undefined}
            />
          </FormField>
          <FormField
            id="confirm-reference"
            label="Referência"
            required={payment.method !== "CASH"}
            error={errors.reference}
          >
            <input
              id="confirm-reference"
              value={reference}
              maxLength={100}
              onChange={(e) => setReference(e.target.value)}
              className={CONTROL_CLASS}
              aria-invalid={errors.reference ? true : undefined}
            />
          </FormField>
          {needsAccount && (
            <FormField
              id="confirm-account"
              label="Conta de destino"
              required
              error={errors.destinationAccountId}
              className="sm:col-span-2"
            >
              <select
                id="confirm-account"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className={CONTROL_CLASS}
                aria-invalid={errors.destinationAccountId ? true : undefined}
              >
                <option value="">Escolha a conta onde o valor entrou…</option>
                {payment.bankAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.bank} — {account.iban}
                  </option>
                ))}
              </select>
            </FormField>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={isPending} className="bg-success text-white hover:bg-success/85">
            {isPending ? "A confirmar…" : "Confirmar e emitir recibo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** UC-10 — Rejeitar (ECR-12b): motivo da lista + descrição obrigatória. */
function RejectDialog({ payment }: { payment: PaymentDetail }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<RejectionReason>(
    payment.possibleDuplicate ? "DUPLICATE_PROOF" : "NOT_IN_STATEMENT",
  );
  const [details, setDetails] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const submit = () => {
    if (details.trim().length < 5) {
      setErrors({ details: "Descreva o motivo da rejeição — o pagador vai lê-lo." });
      return;
    }
    startTransition(async () => {
      const result = await rejectPayment({ id: payment.id, reason, details });
      if (result.error) {
        handleError(result.error, setErrors);
        return;
      }
      toast.success("Pagamento rejeitado. As quotas ficaram livres.");
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" className="rounded-full border-brand-red/40 text-brand-red hover:bg-brand-red/10">
            <XIcon /> Rejeitar
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Rejeitar pagamento</DialogTitle>
          <DialogDescription>
            O pagador é notificado com o motivo e a indicação de como corrigir. As quotas voltam a ficar em aberto.
          </DialogDescription>
        </DialogHeader>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Motivo</legend>
          <div className="grid gap-1.5">
            {(Object.keys(REJECTION_REASON_LABEL) as RejectionReason[]).map((value) => (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-primary/5"
              >
                <input
                  type="radio"
                  name="reject-reason"
                  checked={reason === value}
                  onChange={() => setReason(value)}
                  className="accent-primary"
                />
                {REJECTION_REASON_LABEL[value]}
              </label>
            ))}
          </div>
        </fieldset>
        <FormField id="reject-details" label="Descrição" required error={errors.details}>
          <textarea
            id="reject-details"
            value={details}
            rows={3}
            maxLength={500}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Ex.: a transferência não aparece no extracto de 18/11. Confirme a referência e submeta de novo."
            className={cn(CONTROL_CLASS, "h-auto py-2")}
            aria-invalid={errors.details ? true : undefined}
          />
        </FormField>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={isPending} className="bg-brand-red text-white hover:bg-brand-red/85">
            {isPending ? "A rejeitar…" : "Rejeitar pagamento"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** UC-11 — Anular pagamento confirmado (ECR-13): aviso, motivo e password. */
function VoidDialog({ payment }: { payment: PaymentDetail }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const periods = payment.lines.flatMap((l) => (l.period ? [l.period] : [])).sort();
  const duesText =
    periods.length === 0
      ? null
      : periods.length === 1
        ? `a quota de ${monthLabel(periods[0])}`
        : `as quotas de ${monthLabel(periods[0])} a ${monthLabel(periods[periods.length - 1])}`;
  const reopened = [payment.lineTypes.includes("JOINING_FEE") ? "a jóia" : null, duesText]
    .filter(Boolean)
    .join(" e ");

  const submit = () => {
    if (reason.trim().length < MIN_VOID_REASON) {
      setErrors({ reason: `Explique o motivo da anulação (mínimo ${MIN_VOID_REASON} caracteres).` });
      return;
    }
    startTransition(async () => {
      const result = await voidPayment({ id: payment.id, reason, password: password || undefined });
      if (result.error) {
        handleError(result.error, setErrors);
        return;
      }
      toast.success("Pagamento anulado. O recibo ficou marcado como ANULADO.");
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" className="rounded-full border-brand-red/40 text-brand-red hover:bg-brand-red/10">
            <BanIcon /> Anular pagamento
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Anular pagamento</DialogTitle>
          <DialogDescription>Nenhum dado é apagado: a anulação fica no histórico com criticidade alta.</DialogDescription>
        </DialogHeader>
        <p role="alert" className="flex gap-2 rounded-xl border border-brand-red/30 bg-brand-red/5 p-3 text-sm">
          <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-brand-red" />
          <span>
            {payment.receipt ? (
              <>
                O recibo nº <strong>{payment.receipt.number}</strong> será anulado
              </>
            ) : (
              "O pagamento será anulado"
            )}
            {reopened ? <> e {reopened} voltarão a ficar em aberto.</> : "."} Se o erro era de associado ou de valor, registe
            depois o pagamento correcto (gera um novo recibo).
          </span>
        </p>
        <FormField
          id="void-reason"
          label="Motivo"
          required
          error={errors.reason}
          hint={`${reason.trim().length}/${MIN_VOID_REASON} caracteres no mínimo`}
        >
          <textarea
            id="void-reason"
            value={reason}
            rows={3}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
            className={cn(CONTROL_CLASS, "h-auto py-2")}
            aria-invalid={errors.reason ? true : undefined}
          />
        </FormField>
        <FormField
          id="void-password"
          label="A sua password"
          hint="Re-autenticação exigida pelo UC-11 — ainda sem efeito até existir login (UC-A01)."
        >
          <input
            id="void-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={CONTROL_CLASS}
          />
        </FormField>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={isPending} className="bg-brand-red text-white hover:bg-brand-red/85">
            {isPending ? "A anular…" : "Anular pagamento"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
