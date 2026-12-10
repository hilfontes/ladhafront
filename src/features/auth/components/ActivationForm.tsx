"use client";

import { CheckCircle2Icon, CircleIcon, EyeIcon, EyeOffIcon, LoaderCircleIcon } from "lucide-react";
import { useActionState, useId, useState } from "react";

import { CONTROL_CLASS } from "@/components/forms/FormField";
import { cn } from "@/lib/utils";
import { type ActivationState, activateAccess, activateAdminAccount } from "../actions/session-actions";

/** Mesmas regras do backend (UC-A02), mostradas enquanto se escreve. */
const RULES = [
  { label: "8 ou mais caracteres", test: (v: string) => v.length >= 8 },
  { label: "Uma letra maiúscula", test: (v: string) => /[A-ZÀ-Ý]/.test(v) },
  { label: "Um número", test: (v: string) => /\d/.test(v) },
  { label: "Um caractere especial (! @ # $ % …)", test: (v: string) => /[^\p{L}\p{N}\s]/u.test(v) },
];

interface ActivationFormProps {
  token: string;
  isPasswordReset: boolean;
  terms: { version: number; title: string; content: string } | null;
  /** Associado (UC-04, com aceitação dos termos) ou administrador (UC-19/UC-A02). */
  variant?: "member" | "admin";
}

const INITIAL_STATE: ActivationState = {};

export function ActivationForm({ token, isPasswordReset, terms, variant = "member" }: ActivationFormProps) {
  const [state, formAction, pending] = useActionState(
    variant === "admin" ? activateAdminAccount : activateAccess,
    INITIAL_STATE,
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const ids = useId();

  const fieldError = (name: string) => state.fieldErrors?.[name];

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="token" value={token} />

      <div className="space-y-1.5">
        <label htmlFor={`${ids}-password`} className="text-sm font-medium">
          {isPasswordReset ? "Nova password" : "Password"}
        </label>
        <span className="relative block">
          <input
            id={`${ids}-password`}
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(fieldError("password"))}
            aria-describedby={`${ids}-rules`}
            className={cn(CONTROL_CLASS, "h-11 pr-11")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Esconder a password" : "Mostrar a password"}
            aria-pressed={showPassword}
            className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
          </button>
        </span>
        <ul id={`${ids}-rules`} className="grid gap-1 pt-1 text-xs sm:grid-cols-2">
          {RULES.map((rule) => {
            const ok = rule.test(password);
            return (
              <li key={rule.label} className={cn("flex items-center gap-1.5", ok ? "text-success" : "text-muted-foreground")}>
                {ok ? <CheckCircle2Icon aria-hidden className="size-3.5" /> : <CircleIcon aria-hidden className="size-3.5" />}
                {rule.label}
                <span className="sr-only">{ok ? "(cumprido)" : "(por cumprir)"}</span>
              </li>
            );
          })}
        </ul>
        <FieldErrors messages={fieldError("password")} />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${ids}-confirm`} className="text-sm font-medium">
          Confirmar password
        </label>
        <input
          id={`${ids}-confirm`}
          name="confirmPassword"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          required
          aria-invalid={Boolean(fieldError("confirmPassword"))}
          className={cn(CONTROL_CLASS, "h-11")}
        />
        <FieldErrors messages={fieldError("confirmPassword")} />
      </div>

      {terms && (
        <details className="rounded-2xl border bg-muted/40 p-4 text-sm">
          <summary className="cursor-pointer font-semibold">
            {terms.title} <span className="font-normal text-muted-foreground">(versão {terms.version})</span>
          </summary>
          <div className="mt-3 max-h-64 overflow-y-auto pr-2 whitespace-pre-wrap text-muted-foreground">{terms.content}</div>
        </details>
      )}

      {variant === "member" && (
        <div className="space-y-1.5">
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              name="acceptTerms"
              required
              aria-invalid={Boolean(fieldError("acceptTerms"))}
              className="mt-0.5 size-4 shrink-0 accent-brand-wine"
            />
            <span>Li e aceito os Termos e a Política de Privacidade da LADHA.</span>
          </label>
          <FieldErrors messages={fieldError("acceptTerms")} />
        </div>
      )}

      {state.error && !state.fieldErrors?.password && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand-wine text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-wine-dark disabled:opacity-70"
      >
        {pending && <LoaderCircleIcon className="size-4 animate-spin" />}
        {isPasswordReset ? "Guardar nova password" : "Activar acesso"}
      </button>
    </form>
  );
}

function FieldErrors({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <ul role="alert" className="space-y-0.5 text-sm text-destructive">
      {messages.map((message) => (
        <li key={message}>{message}</li>
      ))}
    </ul>
  );
}
