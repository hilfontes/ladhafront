import { CircleAlertIcon, InfoIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** "Última alteração por X em …" (UC-06 regra 5 / UC-19 critério 1). */
export function UpdatedNote({ updated }: { updated: { at: string; by: string } | null }) {
  return (
    <p className="text-xs text-muted-foreground">
      {updated
        ? `Última alteração por ${updated.by} em ${formatDateTime(updated.at)}.`
        : "Valores por omissão — ainda não alterados."}
    </p>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warning" }) {
  const Icon = tone === "warning" ? CircleAlertIcon : InfoIcon;
  return (
    <p
      className={cn(
        "flex gap-2 rounded-xl border p-3 text-sm",
        tone === "warning" ? "border-warning/30 bg-warning/5" : "border-primary/20 bg-primary/5",
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", tone === "warning" ? "text-warning" : "text-primary")} />
      <span>{children}</span>
    </p>
  );
}

export function Card({
  title,
  actions,
  children,
  className,
}: {
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-xs", className)}>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {actions}
      </header>
      {children}
    </section>
  );
}

export function SectionSkeleton() {
  return (
    <div className="space-y-4" aria-busy aria-label="A carregar">
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}

/** Interruptor acessível (checkbox com aparência de toggle). */
export function Toggle({
  id,
  label,
  checked,
  onChange,
  hint,
  disabled,
}: {
  id: string;
  label: ReactNode;
  checked: boolean;
  onChange: (value: boolean) => void;
  hint?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 rounded-xl p-2 hover:bg-muted/50">
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-ring/40",
          checked ? "bg-primary" : "bg-muted-foreground/30",
        )}
      >
        <span className={cn("size-4 rounded-full bg-white shadow transition-transform", checked && "translate-x-4")} />
      </span>
      <span className="text-sm">
        <span className="font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}
