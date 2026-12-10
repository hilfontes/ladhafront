import { ArrowLeftIcon, LinkIcon, ShieldCheckIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";

import { BrandLogo } from "@/components/layout/BrandLogo";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { ActivationForm } from "@/features/auth/components/ActivationForm";
import { ApiError, apiGet } from "@/lib/api/client";

export const metadata: Metadata = {
  title: "Activar conta de administrador",
  robots: { index: false },
};

const activationSchema = z.object({
  fullName: z.string(),
  email: z.string(),
  role: z.enum(["SUPER_ADMIN", "ADMIN"]),
  isPasswordReset: z.boolean(),
  expiresAt: z.string(),
  twoFactorRequired: z.boolean(),
});

const ROLE_LABEL = { SUPER_ADMIN: "Super Admin", ADMIN: "Administrador" } as const;

/** UC-19 (convite) e UC-A02 (nova password) — ligação enviada pelo Super Admin. */
export default function ActivateAdminPage({ searchParams }: PageProps<"/activar-conta">) {
  return (
    <div className="flex min-h-svh flex-col bg-linear-to-br from-[#4a0d2c] via-brand-wine-dark to-brand-wine">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-6">
        <BrandLogo href={ROUTES.home} className="bg-white/95" />
        <Link
          href={ROUTES.home}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white"
        >
          <ArrowLeftIcon className="size-4" /> Voltar ao site
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-5 pt-4 pb-16 sm:items-center">
        <div className="w-full max-w-lg rounded-3xl bg-card p-6 shadow-xl sm:p-8">
          <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
            <Activation searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

async function Activation({ searchParams }: Pick<PageProps<"/activar-conta">, "searchParams">) {
  const { token: raw } = await searchParams;
  const token = Array.isArray(raw) ? raw[0] : raw;
  if (!token) return <InvalidLink />;

  let info: z.infer<typeof activationSchema>;
  try {
    info = await apiGet("/auth/admin/activation", activationSchema, { token });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 410 || error.status === 400)) return <InvalidLink />;
    throw error;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <p className="text-sm font-semibold tracking-wide text-brand-wine uppercase">Área de gestão</p>
        <h1 className="text-2xl font-bold tracking-tight">
          {info.isPasswordReset ? "Definir nova password" : "Activar a sua conta"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {info.fullName} · {ROLE_LABEL[info.role]} · {info.email}
        </p>
        {info.twoFactorRequired && !info.isPasswordReset && (
          <p className="flex items-start gap-2 rounded-xl bg-brand-blue/5 p-3 text-sm text-muted-foreground">
            <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-brand-blue" />
            No primeiro login vai configurar a verificação em dois passos. Tenha à mão o telemóvel com o Google
            Authenticator, o Microsoft Authenticator ou o Authy.
          </p>
        )}
      </div>
      <ActivationForm token={token} isPasswordReset={info.isPasswordReset} terms={null} variant="admin" />
    </div>
  );
}

function InvalidLink() {
  return (
    <div className="space-y-4 text-center">
      <LinkIcon className="mx-auto size-10 text-brand-wine" />
      <h1 className="text-xl font-bold">Ligação inválida</h1>
      <p className="text-sm text-muted-foreground">
        Esta ligação expirou ou já foi utilizada. Peça uma nova ao Super Admin.
      </p>
      <Link href={ROUTES.signIn} className="inline-block text-sm font-semibold text-brand-wine hover:underline">
        Ir para o login
      </Link>
    </div>
  );
}
