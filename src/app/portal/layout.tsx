import { LogOutIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { ROUTES } from "@/constants/routes";
import { PortalNav } from "@/features/activities/components/portal/PortalNav";
import { leavePortal } from "@/features/payments/actions/portal-actions";
import { getPortalMemberId } from "@/lib/portal-session";

/**
 * Portal do associado (ECR-09/11/14/21–24). Pensado para telemóvel.
 * TODO(UC-A01/UC-04): sessão real do associado; hoje é um modo de demonstração.
 */
export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="sticky top-0 z-40 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
          <Link href={ROUTES.portal.payments} className="flex shrink-0 items-center rounded-xl px-1 py-1 dark:bg-white/95">
            <Image
              src="/brand/ladha-logo-transparent.png"
              alt="LADHA — Portal do associado"
              width={140}
              height={43}
              preload
            />
          </Link>
          <span className="hidden text-sm font-semibold text-muted-foreground sm:inline">Portal do associado</span>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Suspense fallback={null}>
              <SignOut />
            </Suspense>
          </div>
        </div>
        <Suspense fallback={null}>
          <SignedInNav />
        </Suspense>
      </header>
      <div className="border-b bg-warning/10 px-4 py-1.5 text-center text-xs text-foreground/80">
        Modo de demonstração: ainda sem login (UC-A01/UC-04).
      </div>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}

/** Separadores só com sessão (no ecrã de entrada não fazem sentido). */
async function SignedInNav() {
  await connection();
  if (!(await getPortalMemberId())) return null;
  return <PortalNav />;
}

async function SignOut() {
  await connection();
  if (!(await getPortalMemberId())) return null;
  return (
    <form action={leavePortal}>
      <button
        type="submit"
        className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium hover:bg-muted"
      >
        <LogOutIcon className="size-4" /> Sair
      </button>
    </form>
  );
}
