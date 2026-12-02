"use client";

import { CheckCheckIcon, CircleCheckIcon, CircleXIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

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
import { formatKz } from "@/lib/format";
import { confirmPaymentsBatch } from "../actions/payment-actions";
import type { BatchConfirmResult, Payment } from "../schemas/payment.schema";

interface BatchConfirmDialogProps {
  payments: Payment[];
  onDone: () => void;
}

/**
 * UC-10 A3 — barra de selecção + modal "Confirmar em lote" (ECR-12c): mostra o
 * total, confirma cada pagamento de forma independente e apresenta o relatório.
 */
export function BatchConfirmDialog({ payments, onDone }: BatchConfirmDialogProps) {
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState<BatchConfirmResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const total = payments.reduce((sum, p) => sum + p.total, 0);
  const names = new Map(payments.map((p) => [p.id, `${p.payer.name} — ${p.description}`]));

  const confirm = () =>
    startTransition(async () => {
      const result = await confirmPaymentsBatch({ ids: payments.map((p) => p.id) });
      if (result.error) {
        toast.error(result.error.message);
        return;
      }
      setReport(result.data);
      if (result.data.failed === 0) toast.success(`${result.data.confirmed} pagamento(s) confirmado(s).`);
      router.refresh();
    });

  const close = (next: boolean) => {
    setOpen(next);
    if (!next && report) {
      setReport(null);
      onDone();
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/30 bg-accent px-4 py-2.5 text-sm">
      <span>
        <span className="font-semibold">{payments.length}</span> pagamento{payments.length === 1 ? "" : "s"} seleccionado
        {payments.length === 1 ? "" : "s"} · <span className="font-semibold tabular-nums">{formatKz(total)}</span>
      </span>
      <Dialog open={open} onOpenChange={close}>
        <DialogTrigger
          render={
            <Button size="sm" className="rounded-full">
              <CheckCheckIcon /> Confirmar seleccionados
            </Button>
          }
        />
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{report ? "Relatório da confirmação" : "Confirmar em lote"}</DialogTitle>
            <DialogDescription>
              {report
                ? `${report.confirmed} confirmado(s), ${report.failed} com erro. Cada pagamento foi tratado de forma independente.`
                : `Vai confirmar ${payments.length} pagamento(s) no total de ${formatKz(total)}. Cada um gera o seu recibo.`}
            </DialogDescription>
          </DialogHeader>

          <ul className="max-h-72 divide-y overflow-y-auto rounded-xl border text-sm">
            {(report?.results ?? payments.map((p) => ({ id: p.id, ok: null, receiptNumber: null, error: null }))).map(
              (item) => (
                <li key={item.id} className="flex items-start gap-2 px-3 py-2">
                  {item.ok === true && <CircleCheckIcon className="mt-0.5 size-4 shrink-0 text-success" />}
                  {item.ok === false && <CircleXIcon className="mt-0.5 size-4 shrink-0 text-destructive" />}
                  <div className="min-w-0">
                    <p className="truncate">{names.get(item.id)}</p>
                    {item.receiptNumber && <p className="text-xs text-muted-foreground">Recibo {item.receiptNumber}</p>}
                    {item.error && <p className="text-xs text-destructive">{item.error}</p>}
                  </div>
                </li>
              ),
            )}
          </ul>

          <DialogFooter>
            {report ? (
              <Button onClick={() => close(false)}>Fechar</Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => close(false)} disabled={isPending}>
                  Cancelar
                </Button>
                <Button onClick={confirm} disabled={isPending}>
                  {isPending ? "A confirmar…" : `Confirmar ${payments.length}`}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
