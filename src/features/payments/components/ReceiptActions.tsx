"use client";

import { DownloadIcon, EyeIcon, MailIcon, PrinterIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { resendReceipt } from "../actions/payment-actions";

interface ReceiptActionsProps {
  /** URL do PDF inline (Ver/Imprimir); `?download=1` acrescentado para Descarregar. */
  pdfUrl: string;
  /** Só na administração (UC-12: reenviar por email). */
  receiptId?: string;
  compact?: boolean;
  className?: string;
}

/** UC-12 — Ver recibo, Descarregar PDF, Imprimir (e Reenviar, na administração). */
export function ReceiptActions({ pdfUrl, receiptId, compact = false, className }: ReceiptActionsProps) {
  const [isPending, startTransition] = useTransition();
  const button =
    "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-60";
  const downloadUrl = `${pdfUrl}${pdfUrl.includes("?") ? "&" : "?"}download=1`;

  // Imprimir: abre o PDF numa janela e chama a impressão do browser quando carrega.
  const print = () => {
    const frame = document.createElement("iframe");
    frame.style.position = "fixed";
    frame.style.width = "0";
    frame.style.height = "0";
    frame.style.border = "0";
    frame.src = pdfUrl;
    frame.onload = () => {
      try {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
      } catch {
        window.open(pdfUrl, "_blank", "noopener");
      }
      setTimeout(() => frame.remove(), 60_000);
    };
    document.body.appendChild(frame);
  };

  const resend = () =>
    startTransition(async () => {
      if (!receiptId) return;
      const result = await resendReceipt(receiptId);
      if (result.error) toast.error(result.error.message);
      else toast.success("Ligação do recibo reenviada ao pagador.");
    });

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      <a href={pdfUrl} target="_blank" rel="noreferrer" className={button}>
        <EyeIcon className="size-4" /> {compact ? "Ver" : "Ver recibo"}
      </a>
      <a href={downloadUrl} className={button}>
        <DownloadIcon className="size-4" /> {compact ? "PDF" : "Descarregar PDF"}
      </a>
      <button type="button" onClick={print} className={button}>
        <PrinterIcon className="size-4" /> Imprimir
      </button>
      {receiptId && (
        <button type="button" onClick={resend} disabled={isPending} className={button}>
          <MailIcon className="size-4" /> {isPending ? "A reenviar…" : "Reenviar"}
        </button>
      )}
    </div>
  );
}
