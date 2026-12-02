"use client";

import { DownloadIcon, EyeIcon, PrinterIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface TicketActionsProps {
  /** URL do PDF inline (Ver/Imprimir); `?download=1` acrescentado para Descarregar. */
  pdfUrl: string;
  compact?: boolean;
  className?: string;
}

/** UC-14 passo 9 / UC-15 passo 8 — Ver, Descarregar e Imprimir os ingressos. */
export function TicketActions({ pdfUrl, compact = false, className }: TicketActionsProps) {
  const button =
    "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors hover:bg-muted";
  const downloadUrl = `${pdfUrl}${pdfUrl.includes("?") ? "&" : "?"}download=1`;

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

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      <a href={pdfUrl} target="_blank" rel="noreferrer" className={button}>
        <EyeIcon className="size-4" /> {compact ? "Ver" : "Ver ingressos"}
      </a>
      <a href={downloadUrl} className={button}>
        <DownloadIcon className="size-4" /> {compact ? "PDF" : "Descarregar"}
      </a>
      <button type="button" onClick={print} className={button}>
        <PrinterIcon className="size-4" /> Imprimir
      </button>
    </div>
  );
}
