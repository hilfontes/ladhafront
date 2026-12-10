"use client";

import { ArrowLeftIcon, EyeIcon, EyeOffIcon, IdCardIcon, LoaderCircleIcon, LockKeyholeIcon, SmartphoneIcon } from "lucide-react";
import { useActionState, useId, useState } from "react";

import { CONTROL_CLASS } from "@/components/forms/FormField";
import { cn } from "@/lib/utils";
import { type SignInState, signIn } from "../actions/session-actions";

const INITIAL: SignInState = {};

const SUBMIT_CLASS =
  "flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand-wine text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-wine-dark focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-70";

/**
 * UC-A01 — login único: email ou Nº de associado + password. O perfil vem das
 * credenciais; um administrador segue para o código 2FA.
 */
export function SignInForm({ next }: { next: string }) {
  // "Voltar" remonta o fluxo (estado novo) mas mantém o identificador escrito.
  const [round, setRound] = useState({ n: 0, identifier: "" });
  return (
    <SignInFlow
      key={round.n}
      next={next}
      initialIdentifier={round.identifier}
      onRestart={(identifier) => setRound((r) => ({ n: r.n + 1, identifier }))}
    />
  );
}

function SignInFlow({
  next,
  initialIdentifier,
  onRestart,
}: {
  next: string;
  initialIdentifier: string;
  onRestart: (identifier: string) => void;
}) {
  const [state, formAction, pending] = useActionState(signIn, { ...INITIAL, identifier: initialIdentifier });
  if (state.step && state.challengeToken) {
    return (
      <SecondStep state={state} action={formAction} pending={pending} next={next} onBack={() => onRestart(state.identifier ?? "")} />
    );
  }
  return <PasswordStep state={state} action={formAction} pending={pending} next={next} />;
}

function ErrorBox({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  );
}

function PasswordStep({
  state,
  action,
  pending,
  next,
}: {
  state: SignInState;
  action: (formData: FormData) => void;
  pending: boolean;
  next: string;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const errorId = useId();
  return (
    <form action={action} className="space-y-4" aria-describedby={state.error ? errorId : undefined}>
      <input type="hidden" name="next" value={next} />
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Email ou Nº de associado</span>
        <span className="relative block">
          <IdCardIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            name="identifier"
            autoComplete="username"
            required
            defaultValue={state.identifier}
            aria-invalid={Boolean(state.error)}
            className={cn(CONTROL_CLASS, "h-11 pl-9")}
          />
        </span>
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Password</span>
        <span className="relative block">
          <LockKeyholeIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            aria-invalid={Boolean(state.error)}
            className={cn(CONTROL_CLASS, "h-11 pr-11 pl-9")}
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
      </label>
      <ErrorBox id={errorId} message={state.error} />
      <button type="submit" disabled={pending} className={SUBMIT_CLASS}>
        {pending && <LoaderCircleIcon className="size-4 animate-spin" />}
        {pending ? "A entrar…" : "Entrar"}
      </button>
      <p className="text-center text-xs text-muted-foreground">A sessão termina automaticamente ao fim de 8 horas.</p>
    </form>
  );
}

function SecondStep({
  state,
  action,
  pending,
  next,
  onBack,
}: {
  state: SignInState;
  action: (formData: FormData) => void;
  pending: boolean;
  next: string;
  onBack: () => void;
}) {
  const errorId = useId();
  const setup = state.step === "TOTP_SETUP";
  return (
    <form action={action} className="space-y-4" aria-describedby={state.error ? errorId : undefined}>
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="challengeToken" value={state.challengeToken} />

      {setup ? (
        <div className="space-y-3 rounded-2xl border bg-muted/40 p-4 text-sm">
          <p className="font-semibold">Configure a verificação em dois passos</p>
          <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
            <li>Instale o Google Authenticator, o Microsoft Authenticator ou o Authy no telemóvel.</li>
            <li>Na aplicação, escolha &laquo;Adicionar conta&raquo; e leia este código QR.</li>
            <li>Escreva abaixo o código de 6 dígitos que aparece.</li>
          </ol>
          {state.qrDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- data URL gerado pela API
            <img src={state.qrDataUrl} alt="Código QR para a aplicação autenticadora" width={180} height={180} className="mx-auto rounded-xl bg-white p-2" />
          )}
          <p className="text-center text-xs text-muted-foreground">
            Sem câmara? Introduza a chave:{" "}
            <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[11px] break-all text-foreground">{state.secret}</code>
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-2xl border bg-muted/40 p-4 text-sm">
          <SmartphoneIcon className="mt-0.5 size-5 shrink-0 text-brand-wine" />
          <p className="text-muted-foreground">
            Abra a aplicação autenticadora e introduza o código de 6 dígitos da conta <strong>LADHA</strong>.
          </p>
        </div>
      )}

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Código de verificação</span>
        <input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}"
          maxLength={7}
          required
          autoFocus
          aria-invalid={Boolean(state.error)}
          className={cn(CONTROL_CLASS, "h-12 text-center font-mono text-xl tracking-[0.4em]")}
        />
      </label>
      <ErrorBox id={errorId} message={state.error} />
      <button type="submit" disabled={pending} className={SUBMIT_CLASS}>
        {pending && <LoaderCircleIcon className="size-4 animate-spin" />}
        {setup ? "Activar e entrar" : "Entrar"}
      </button>
      <button
        type="button"
        onClick={onBack}
        className="mx-auto flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> Voltar
      </button>
    </form>
  );
}
