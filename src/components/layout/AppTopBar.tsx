import { SettingsIcon, WalletIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { ADMIN_NAV, ROUTES } from "@/constants/routes";
import { PendingCountBadge } from "@/features/payments/components/PaymentsSection";
import { BrandLogo } from "./BrandLogo";
import { MainNav } from "./MainNav";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";

/**
 * Utilizador mostrado enquanto não existe autenticação (UC-A01).
 * TODO(UC-A01): obter da sessão.
 */
const PLACEHOLDER_USER = { name: "Administrador LADHA", roleLabel: "Administrador" };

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
          <UserMenu name={PLACEHOLDER_USER.name} roleLabel={PLACEHOLDER_USER.roleLabel} />
        </div>
      </div>

      {/* Navegação em ecrãs pequenos: faixa deslizante por baixo da barra. */}
      <div className="overflow-x-auto border-t px-2 py-1.5 md:hidden">
        <MainNav items={ADMIN_NAV} badges={NAV_BADGES} />
      </div>
    </header>
  );
}
