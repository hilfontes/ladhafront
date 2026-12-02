"use client";

import { GiftIcon, PaperclipIcon, Undo2Icon } from "lucide-react";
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
import { convertToDonation, refundPayment } from "@/features/activities/actions/activity-actions";
import { firstErrors, type ActionError } from "@/lib/actions/action-result";
import { formatKz } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MAX_PROOF_BYTES, PAYMENT_METHOD_LABEL } from "../constants";
import type { Payment, PaymentMethod } from "../schemas/payment.schema";

const MIN_TEXT = 10;

type RefundTarget = Pick<Payment, "id" | "status" | "total" | "payer" | "description" | "refundRequest">;

function handleError(error: ActionError, setErrors: (errors: Record<string, string>) => void, router: () => void) {
  const fields = firstErrors(error);
  setErrors(fields);
  if (Object.keys(fields).length === 0) toast.error(error.message);
  if (error.code === "PAYMENT_ALREADY_PROCESSED") router();
}

/** UC-16 — ECR-26a: Registar reembolso / Converter em donativo. */
export function RefundActions({
  payment,
  today,
  compact = false,
}: {
  payment: RefundTarget;
  /** Hoje em Luanda (AAAA-MM-DD), calculado no servidor. */
  today: string;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <RefundDialog payment={payment} today={today} compact={compact} />
      <DonationDialog payment={payment} compact={compact} />
    </div>
  );
}

function RefundDialog({ payment, today, compact }: { payment: RefundTarget; today: string; compact: boolean }) {
  const individual = payment.status === "CONFIRMED";
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>("BANK_TRANSFER");
  const [date, setDate] = useState(today);
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const submit = () => {
    const local: Record<string, string> = {};
    if (method !== "CASH" && !reference.trim()) local.reference = "Indique a referência da operação de reembolso.";
    if (!date || date > today) local.date = "A data do reembolso não pode ser futura.";
    if (individual && reason.trim().length < MIN_TEXT) {
      local.reason = `Indique o motivo do reembolso (mínimo ${MIN_TEXT} caracteres).`;
    }
    if (proof && proof.size > MAX_PROOF_BYTES) local.proof = "O comprovativo não pode ter mais de 5 MB.";
    setErrors(local);
    if (Object.keys(local).length > 0) return;

    const form = new FormData();
    form.set(
      "data",
      JSON.stringify({ method, date, reference: reference.trim() || null, reason: reason.trim() || null }),
    );
    if (proof) form.set("proof", proof);
    startTransition(async () => {
      const result = await refundPayment(payment.id, form);
      if (result.error) {
        handleError(result.error, setErrors, () => {
          setOpen(false);
          router.refresh();
        });
        return;
      }
      toast.success("Reembolso registado. O recibo ficou marcado como REEMBOLSADO.");
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size={compact ? "sm" : "default"} className="rounded-full">
            <Undo2Icon /> Registar reembolso
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Registar reembolso</DialogTitle>
          <DialogDescription>
            Reembolso do valor total ({formatKz(payment.total)}) a {payment.payer.name}. Os ingressos passam a
            &quot;Reembolsado&quot; e o recibo original fica com a marca REEMBOLSADO.
            {individual && " Os lugares voltam a ficar disponíveis."}
          </DialogDescription>
        </DialogHeader>
        {payment.refundRequest && (
          <p className="rounded-xl bg-muted/60 p-3 text-sm">{payment.refundRequest.reason}</p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField id="refund-method" label="Método" required error={errors.method}>
            <select
              id="refund-method"
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className={CONTROL_CLASS}
            >
              {(Object.keys(PAYMENT_METHOD_LABEL) as PaymentMethod[]).map((m) => (
                <option key={m} value={m}>
                  {PAYMENT_METHOD_LABEL[m]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="refund-date" label="Data do reembolso" required error={errors.date}>
            <input
              id="refund-date"
              type="date"
              value={date}
              max={today}
              onChange={(e) => setDate(e.target.value)}
              className={CONTROL_CLASS}
              aria-invalid={errors.date ? true : undefined}
            />
          </FormField>
          <FormField
            id="refund-reference"
            label="Referência"
            required={method !== "CASH"}
            error={errors.reference}
            className="sm:col-span-2"
          >
            <input
              id="refund-reference"
              value={reference}
              maxLength={100}
              onChange={(e) => setReference(e.target.value)}
              className={CONTROL_CLASS}
              aria-invalid={errors.reference ? true : undefined}
            />
          </FormField>
          <FormField
            id="refund-reason"
            label="Motivo"
            required={individual}
            error={errors.reason}
            hint={individual ? "Reembolso individual (o comprador desistiu): o motivo é obrigatório." : "Opcional."}
            className="sm:col-span-2"
          >
            <textarea
              id="refund-reason"
              value={reason}
              rows={2}
              maxLength={500}
              onChange={(e) => setReason(e.target.value)}
              className={cn(CONTROL_CLASS, "h-auto py-2")}
              aria-invalid={errors.reason ? true : undefined}
            />
          </FormField>
          <FormField
            id="refund-proof"
            label="Comprovativo do reembolso"
            error={errors.proof}
            hint="PDF, JPG ou PNG até 5 MB (opcional)"
            className="sm:col-span-2"
          >
            <label
              htmlFor="refund-proof"
              className={cn(CONTROL_CLASS, "flex cursor-pointer items-center gap-2 text-muted-foreground")}
            >
              <PaperclipIcon className="size-4" />
              <span className="truncate">{proof ? proof.name : "Escolher ficheiro…"}</span>
            </label>
            <input
              id="refund-proof"
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              className="sr-only"
              onChange={(e) => setProof(e.target.files?.[0] ?? null)}
            />
          </FormField>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={isPending}>
            {isPending ? "A registar…" : "Registar reembolso"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DonationDialog({ payment, compact }: { payment: RefundTarget; compact: boolean }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const submit = () => {
    if (note.trim().length < MIN_TEXT) {
      setErrors({ note: "Registe a concordância do comprador (quem, quando e como aceitou)." });
      return;
    }
    startTransition(async () => {
      const result = await convertToDonation(payment.id, note.trim());
      if (result.error) {
        handleError(result.error, setErrors, () => {
          setOpen(false);
          router.refresh();
        });
        return;
      }
      toast.success("Valor convertido em donativo. Os ingressos foram anulados.");
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size={compact ? "sm" : "default"} className="rounded-full">
            <GiftIcon /> Converter em donativo
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Converter em donativo</DialogTitle>
          <DialogDescription>
            Só com a concordância do comprador. O pagamento de {formatKz(payment.total)} mantém-se confirmado, os
            ingressos passam a &quot;Anulado&quot; e o recibo ganha a menção &quot;Valor convertido em donativo&quot;.
          </DialogDescription>
        </DialogHeader>
        <FormField
          id="donation-note"
          label="Concordância do comprador"
          required
          error={errors.note}
          hint="Ex.: aceitou por telefone a 21/11, falou com a tesouraria."
        >
          <textarea
            id="donation-note"
            value={note}
            rows={3}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            className={cn(CONTROL_CLASS, "h-auto py-2")}
            aria-invalid={errors.note ? true : undefined}
          />
        </FormField>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={isPending}>
            {isPending ? "A converter…" : "Converter em donativo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
