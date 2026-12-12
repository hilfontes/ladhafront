import { Suspense } from "react";

import { AppTopBar } from "@/components/layout/AppTopBar";
import { TwoFactorExemptionBanner } from "@/features/auth/components/TwoFactorExemptionBanner";

// Sessão e perfil verificados no proxy (cookie) e na API (token, UC-A01).
export default function AdminLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-svh flex-col">
      <AppTopBar />
      <Suspense fallback={null}>
        <TwoFactorExemptionBanner />
      </Suspense>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      <footer className="border-t py-4 text-center text-xs text-muted-foreground">
        LADHA — Liga dos Amigos de Doentes Hematológicos de Angola · Sede: Hospital Pediátrico David Bernardino,
        Luanda
      </footer>
    </div>
  );
}
