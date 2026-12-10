"use client";

import { CheckCircle2Icon, LoaderCircleIcon } from "lucide-react";
import { useActionState, useId } from "react";

import { CONTROL_CLASS } from "@/components/forms/FormField";
import { cn } from "@/lib/utils";
import { changeAdminPassword } from "../actions/session-actions";

type State = { error?: string; fieldErrors?: Record<string, string[]>; done?: boolean };

const FIELDS = [
  { name: "currentPassword", label: "Password actual", autoComplete: "current-password" },
  { name: "newPassword", label: "Nova password", autoComplete: "new-password" },
  { name: "confirmPassword", label: "Confirmar nova password", autoComplete: "new-password" },
] as const;

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState<State, FormData>(changeAdminPassword, {});
  const ids = useId();

  return (
    <form action={formAction} className="space-y-4" key={state.done ? "done" : "form"}>
      {state.done && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-success/10 px-3 py-2 text-sm text-success">
          <CheckCircle2Icon className="size-4" /> Password alterada. As outras sessões foram terminadas.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {FIELDS.map((field) => {
          const errors = state.fieldErrors?.[field.name];
          return (
            <div key={field.name} className="space-y-1.5">
              <label htmlFor={`${ids}-${field.name}`} className="text-sm font-medium">
                {field.label}
              </label>
              <input
                id={`${ids}-${field.name}`}
                name={field.name}
                type="password"
                autoComplete={field.autoComplete}
                required
                aria-invalid={Boolean(errors)}
                className={cn(CONTROL_CLASS, "h-10")}
              />
              {errors?.map((message) => (
                <p key={message} className="text-xs text-destructive">
                  {message}
                </p>
              ))}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        A nova password precisa de 8 ou mais caracteres, uma maiúscula, um número e um caractere especial.
      </p>
      {state.error && !state.fieldErrors && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-60"
      >
        {pending && <LoaderCircleIcon className="size-4 animate-spin" />} Alterar password
      </button>
    </form>
  );
}
