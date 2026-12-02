import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { TICKET_PURCHASE_STATE_TONE } from "../../constants";
import type { TicketPurchaseState } from "../../schemas/activity.schema";

const TONE_CLASS = {
  success: "bg-success/10 text-success ring-success/20",
  warning: "bg-warning/10 text-warning ring-warning/25",
  muted: "bg-muted text-muted-foreground ring-border",
  danger: "bg-brand-red/10 text-brand-red ring-brand-red/20",
  info: "bg-primary/10 text-primary ring-primary/20",
} as const;

/** Estado de uma compra de ingressos (pílula colorida). */
export function PurchaseStateBadge({ state, label }: { state: TicketPurchaseState; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset",
        TONE_CLASS[TICKET_PURCHASE_STATE_TONE[state]],
      )}
    >
      {label}
    </span>
  );
}

/** Vendidos / lotação com barra de progresso. */
export function SoldProgress({ sold, capacity, className }: { sold: number; capacity: number | null; className?: string }) {
  const ratio = capacity ? Math.min(1, sold / capacity) : 0;
  return (
    <div className={cn("min-w-28 space-y-1", className)}>
      <p className="text-sm tabular-nums">
        <span className="font-semibold">{sold}</span>
        <span className="text-muted-foreground"> / {capacity ?? "∞"}</span>
      </p>
      {capacity !== null && (
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div
            className={cn("h-full rounded-full", ratio >= 1 ? "bg-brand-red" : ratio >= 0.8 ? "bg-warning" : "bg-primary")}
            style={{ width: `${Math.round(ratio * 100)}%` }}
          />
        </div>
      )}
    </div>
  );
}

export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
      <dt className="text-sm text-muted-foreground sm:w-44 sm:shrink-0">{label}</dt>
      <dd className="text-sm font-medium">{children}</dd>
    </div>
  );
}

export function Panel({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-xs", className)}>
      {(title || actions) && (
        <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="font-semibold">{title}</h2>}
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}
