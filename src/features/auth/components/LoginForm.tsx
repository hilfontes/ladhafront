import Link from "next/link";

import { ROUTES } from "@/constants/routes";
import { SignInForm } from "./SignInForm";

interface LoginFormProps {
  /** Portal do associado em modo de demonstração (só fora de produção). */
  portalDemo: boolean;
  contactPhones: string;
  /** Página a abrir depois do login (validada no servidor). */
  next: string;
}

/**
 * Login único (UC-A01): não se escolhe o perfil — as credenciais dizem se é um
 * administrador (segue para o 2FA) ou um associado (segue para o portal).
 */
export function LoginForm({ portalDemo, contactPhones, next }: LoginFormProps) {
  return (
    <div className="space-y-5">
      <SignInForm next={next} />
      <div className="rounded-2xl border border-brand-blue/20 bg-brand-blue/5 p-4 text-sm">
        <p className="font-semibold text-foreground">Primeiro acesso ou esqueceu a password?</p>
        <p className="mt-1 text-muted-foreground">
          As contas são criadas pela LADHA. Os associados pedem a ligação de activação pelo telefone{" "}
          <span className="font-medium whitespace-nowrap text-foreground">{contactPhones}</span>; os administradores
          pedem-na ao Super Admin.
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
  );
}
