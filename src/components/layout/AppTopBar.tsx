import { SettingsIcon, WalletIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { ADMIN_NAV, ROUTES } from "@/constants/routes";
import { SessionWatcher } from "@/features/auth/components/SessionWatcher";
import { PendingCountBadge } from "@/features/payments/components/PaymentsSection";
import { ADMIN_ROLE_LABEL, getAdminSession } from "@/lib/admin-session";
import { BrandLogo } from "./BrandLogo";
import { MainNav } from "./MainNav";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";

/** UC-10 passo 1 — badge "por confirmar" no menu Pagamentos. */
const NAV_BADGES = {
  [ROUTES.payments.list]: (
    <Suspense fallback={null}>
      <PendingCountBadge />
    </Suspense>
  ),
};

export function AppTopBar() {
  return (
    <header className="sticky top-0 z-40 border-b bg-card/90 backdrop-blur supports-backdrop-filter:bg-card/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <BrandLogo />

        <MainNav items={ADMIN_NAV} badges={NAV_BADGES} className="hidden flex-1 justify-center md:flex" />

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <ThemeToggle />
          <Link
            href={ROUTES.settings}
            aria-label="Configurações"
            className="hidden size-9 items-center justify-center rounded-full border text-foreground/70 transition-colors hover:bg-muted hover:text-foreground sm:flex"
          >
            <SettingsIcon className="size-4" />
          </Link>
          <Link
            href={ROUTES.payments.new}
            className="hidden items-center gap-1.5 rounded-full border border-brand-wine/40 px-3.5 py-2 text-sm font-semibold text-brand-wine transition-colors hover:bg-brand-wine/10 lg:flex"
          >
            <WalletIcon className="size-4" />
            Registar pagamento
          </Link>
          <Suspense fallback={<span className="size-9 rounded-full bg-muted" aria-hidden />}>
            <CurrentUser />
          </Suspense>
        </div>
      </div>

      {/* Navegação em ecrãs pequenos: faixa deslizante por baixo da barra. */}
      <div className="overflow-x-auto border-t px-2 py-1.5 md:hidden">
        <MainNav items={ADMIN_NAV} badges={NAV_BADGES} />
      </div>
    </header>
  );
}

/** Administrador com sessão (UC-A01) e vigilância da sessão (UC-A03). */
async function CurrentUser() {
  const session = await getAdminSession();
  if (!session) {
    // Desenvolvimento local sem login (a API aceita pedidos sem sessão).
    return <UserMenu name="Administrador (sem sessão)" roleLabel="Desenvolvimento" />;
  }
  return (
    <>
      <UserMenu name={session.name} roleLabel={ADMIN_ROLE_LABEL[session.adminRole]} />
      <SessionWatcher idleTimeoutMinutes={session.idleTimeoutMinutes} />
    </>
  );
}
