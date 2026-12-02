import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Classes base dos controlos (input, select, textarea) — iguais em todo o lado. */
export const CONTROL_CLASS =
  "h-10 w-full rounded-xl border bg-card px-3 text-sm shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70 aria-invalid:border-destructive aria-invalid:ring-destructive/20";

interface FormFieldProps {
  id: string;
  label: ReactNode;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Label + controlo + ajuda + erro, com ligações ARIA. O controlo (children)
 * deve usar `id`, `aria-invalid` e `aria-describedby={describedBy(id, …)}`.
 */
export function FormField({ id, label, required, hint, error, className, children }: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
        {required && (
          <span className="ml-0.5 text-brand-red" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Valor de `aria-describedby` para um controlo de FormField. */
export function describedBy(id: string, { error, hint }: { error?: string; hint?: boolean }): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

interface FormSectionProps {
  letter: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Secção do formulário com a letra da ficha em papel (A–F). */
export function FormSection({ letter, title, description, children, className }: FormSectionProps) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-xs sm:p-6", className)}>
      <header className="mb-5 flex items-start gap-3">
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-bold text-primary"
        >
          {letter}
        </span>
        <div>
          <h2 className="font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}
