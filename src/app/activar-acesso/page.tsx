import { ArrowLeftIcon, LinkIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";

import { BrandLogo } from "@/components/layout/BrandLogo";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { ActivationForm } from "@/features/auth/components/ActivationForm";
import { FALLBACK_CONTACTS } from "@/features/site/content";
import { ApiError, apiGet } from "@/lib/api/client";
import { formatMemberNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Activar acesso ao portal",
  robots: { index: false },
};

const activationSchema = z.object({
  fullName: z.string(),
  memberNumber: z.number().int(),
  email: z.string(),
  isPasswordReset: z.boolean(),
  expiresAt: z.string(),
  terms: z.object({ version: z.number().int(), title: z.string(), content: z.string() }).nullable(),
});

/** UC-04 (ECR-06) — página pública aberta pela ligação de activação. */
export default function ActivateAccessPage({ searchParams }: PageProps<"/activar-acesso">) {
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

async function Activation({ searchParams }: Pick<PageProps<"/activar-acesso">, "searchParams">) {
  const { token: raw } = await searchParams;
  const token = Array.isArray(raw) ? raw[0] : raw;
  if (!token) return <InvalidLink />;

  let info: z.infer<typeof activationSchema>;
  try {
    info = await apiGet("/portal-auth/activation", activationSchema, { token });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 410 || error.status === 400)) return <InvalidLink />;
    throw error;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <p className="text-sm font-semibold tracking-wide text-brand-wine uppercase">Portal do associado</p>
        <h1 className="text-2xl font-bold tracking-tight">
          {info.isPasswordReset ? "Definir nova password" : "Bem-vindo à LADHA"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {info.fullName} · Associado nº {formatMemberNumber(info.memberNumber)}
        </p>
        <p className="text-sm text-muted-foreground">
          Defina a sua password para entrar no portal com o email <span className="font-medium text-foreground">{info.email}</span>{" "}
          ou com o seu Nº de associado.
        </p>
      </div>
      <ActivationForm token={token} isPasswordReset={info.isPasswordReset} terms={info.terms} />
    </div>
  );
}

function InvalidLink() {
  return (
    <div className="space-y-4 text-center">
      <LinkIcon className="mx-auto size-10 text-brand-wine" />
      <h1 className="text-xl font-bold">Ligação inválida</h1>
      <p className="text-sm text-muted-foreground">
        Esta ligação expirou ou já foi utilizada. Contacte a LADHA para receber um novo convite
        {" "}(<span className="whitespace-nowrap">{FALLBACK_CONTACTS.phones}</span>).
      </p>
      <Link href={ROUTES.home} className="inline-block text-sm font-semibold text-brand-wine hover:underline">
        Ir para o site da LADHA
      </Link>
    </div>
  );
}
