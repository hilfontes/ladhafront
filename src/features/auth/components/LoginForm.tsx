"use client";

import {
  EyeIcon,
  EyeOffIcon,
  IdCardIcon,
  LoaderCircleIcon,
  LockKeyholeIcon,
  ShieldCheckIcon,
  UserRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { useActionState, useId, useState } from "react";

import { CONTROL_CLASS } from "@/components/forms/FormField";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { type LoginState, signInAdmin, signInMember } from "../actions/session-actions";

export type LoginProfile = "admin" | "member";

interface LoginFormProps {
  /** Portal do associado em modo de demonstração (só fora de produção). */
  portalDemo: boolean;
  contactPhones: string;
  /** Página a abrir depois do login (validada no servidor). */
  next: string;
  /** Separador aberto ao chegar (ex.: ?perfil=associado). */
  initialProfile: LoginProfile;
}

export function LoginForm({ portalDemo, contactPhones, next, initialProfile }: LoginFormProps) {
  const [profile, setProfile] = useState<LoginProfile>(initialProfile);
  const tabsId = useId();

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Perfil de acesso" className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
        <ProfileTab id={`${tabsId}-admin`} panelId={`${tabsId}-admin-panel`} active={profile === "admin"} onSelect={() => setProfile("admin")}>
          <ShieldCheckIcon className="size-4" /> Administrador
        </ProfileTab>
        <ProfileTab id={`${tabsId}-member`} panelId={`${tabsId}-member-panel`} active={profile === "member"} onSelect={() => setProfile("member")}>
          <UserRoundIcon className="size-4" /> Associado
        </ProfileTab>
      </div>

      <div id={`${tabsId}-admin-panel`} role="tabpanel" aria-labelledby={`${tabsId}-admin`} hidden={profile !== "admin"}>
        <CredentialsForm
          action={signInAdmin}
          next={next}
          identifierName="username"
          identifierLabel="Utilizador"
          identifierIcon={<UserRoundIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />}
          passwordLabel="Senha"
        />
      </div>
      <div id={`${tabsId}-member-panel`} role="tabpanel" aria-labelledby={`${tabsId}-member`} hidden={profile !== "member"}>
        <div className="space-y-5">
          <CredentialsForm
            action={signInMember}
            next={next}
            identifierName="identifier"
            identifierLabel="Email ou Nº de associado"
            identifierIcon={<IdCardIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />}
            passwordLabel="Password"
          />
          <div className="rounded-2xl border border-brand-blue/20 bg-brand-blue/5 p-4 text-sm">
            <p className="font-semibold text-foreground">Primeiro acesso ou esqueceu a password?</p>
            <p className="mt-1 text-muted-foreground">
              O acesso ao portal é criado pela LADHA. Peça a ligação de activação pelo telefone{" "}
              <span className="font-medium whitespace-nowrap text-foreground">{contactPhones}</span>.
            </p>
          </div>
          {portalDemo && (
            <Link
              href={ROUTES.portal.demoSignIn}
              className="flex h-11 w-full items-center justify-center rounded-full border text-sm font-semibold transition-colors hover:bg-muted"
            >
              Abrir o portal em modo de demonstração
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileTab({
  id,
  panelId,
  active,
  onSelect,
  children,
}: {
  id: string;
  panelId: string;
  active: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      id={id}
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls={panelId}
      onClick={onSelect}
      className={cn(
        "flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        active ? "bg-card text-brand-wine shadow-xs" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

const INITIAL_STATE: LoginState = {};

function CredentialsForm({
  action,
  next,
  identifierName,
  identifierLabel,
  identifierIcon,
  passwordLabel,
}: {
  action: (prev: LoginState, formData: FormData) => Promise<LoginState>;
  next: string;
  identifierName: "username" | "identifier";
  identifierLabel: string;
  identifierIcon: React.ReactNode;
  passwordLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_STATE);
  const [showPassword, setShowPassword] = useState(false);
  const errorId = useId();

  return (
    <form action={formAction} className="space-y-4" aria-describedby={state.error ? errorId : undefined}>
      <input type="hidden" name="next" value={next} />

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">{identifierLabel}</span>
        <span className="relative block">
          {identifierIcon}
          <input
            name={identifierName}
            autoComplete="username"
            required
            defaultValue={state.username}
            aria-invalid={Boolean(state.error)}
            className={cn(CONTROL_CLASS, "h-11 pl-9")}
          />
        </span>
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">{passwordLabel}</span>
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
            className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
          </button>
        </span>
      </label>

      {state.error && (
        <p id={errorId} role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand-wine text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-wine-dark focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-70"
      >
        {pending && <LoaderCircleIcon className="size-4 animate-spin" />}
        {pending ? "A entrar…" : "Entrar"}
      </button>
      <p className="text-center text-xs text-muted-foreground">A sessão termina automaticamente ao fim de 8 horas.</p>
    </form>
  );
}
