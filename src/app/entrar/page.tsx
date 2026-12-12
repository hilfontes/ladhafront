import { ArrowLeftIcon, CheckCircle2Icon, InfoIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BrandLogo } from "@/components/layout/BrandLogo";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { SiteCarousel } from "@/features/site/components/SiteCarousel";
import { DEFAULT_SITE_CONTENT, FALLBACK_CONTACTS } from "@/features/site/content";
import { getCarouselActivities, getSiteContent } from "@/features/site/queries";
import { safeNextPath } from "@/lib/auth/session-token";
import { isPortalDemoEnabled } from "@/lib/portal-session";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Acesso à área de gestão e ao portal do associado da LADHA.",
};

/** Login (UC-A01, provisório): painel da marca com o carrossel + formulário. */
export default function SignInPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <aside className="relative overflow-hidden bg-linear-to-br from-[#4a0d2c] via-brand-wine-dark to-brand-wine px-5 py-8 text-white sm:px-10 lg:flex lg:flex-col lg:justify-between lg:px-14 lg:py-12">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-white/5" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-20 size-80 rounded-full bg-brand-blue/20 blur-2xl" />

        <div className="relative flex items-center justify-between gap-4">
          <BrandLogo href={ROUTES.home} className="bg-white/95" />
          <Link
            href={ROUTES.home}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ArrowLeftIcon className="size-4" /> Voltar ao site
          </Link>
        </div>

        <div className="relative mt-8 hidden max-w-3xl space-y-6 lg:block">
          <div className="space-y-2">
            <p className="text-sm font-semibold tracking-widest text-white/70 uppercase">Liga dos Amigos de Doentes Hematológicos de Angola</p>
            <h1 className="text-3xl font-bold tracking-tight text-balance xl:text-4xl">
              Juntos pelo diagnóstico precoce e pelo cuidado das doenças do sangue.
            </h1>
          </div>
          <Suspense fallback={<Skeleton className="aspect-video w-full rounded-3xl bg-white/10" />}>
            <ActivitiesCarousel />
          </Suspense>
        </div>

        <p className="relative mt-8 hidden text-lg font-semibold text-white/90 lg:block">
          <span className="mr-2 inline-block size-2.5 rounded-full bg-brand-red align-middle" />
          <Suspense fallback={DEFAULT_SITE_CONTENT.tagline}>
            <Tagline />
          </Suspense>
        </p>
      </aside>

      <main className="flex items-center justify-center bg-background px-5 py-10 sm:px-10">
        <div className="w-full max-w-md space-y-8">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">Entrar</h2>
            <p className="text-sm text-muted-foreground">Administradores e associados entram aqui com as suas credenciais.</p>
          </div>

          <div className="rounded-3xl border bg-card p-6 shadow-sm sm:p-7">
            <Suspense fallback={<Skeleton className="h-72 rounded-2xl" />}>
              <SignInForm searchParams={searchParams} />
            </Suspense>
          </div>

          <p className="text-center text-xs text-muted-foreground">
            LADHA · Liga dos Amigos de Doentes Hematológicos de Angola
          </p>
        </div>
      </main>
    </div>
  );
}

/** Actividades em destaque (as mesmas do carrossel da página inicial). */
async function ActivitiesCarousel() {
  const [activities, site] = await Promise.all([getCarouselActivities(), getSiteContent()]);
  return <SiteCarousel activities={activities} tagline={site.tagline} />;
}

/** Frase de destaque do site (Configurações → Organização). */
async function Tagline() {
  return (await getSiteContent()).tagline;
}

/** UC-A03 — porque terminou a sessão (?motivo= vindo de /sair). */
const SESSION_ENDED: Record<string, string> = {
  saida: "Sessão terminada. Até breve!",
  sessao: "A sua sessão terminou. Entre novamente.",
  inactividade: "A sessão terminou por inactividade. Entre novamente.",
  "outro-dispositivo": "A sua sessão terminou porque iniciou sessão noutro dispositivo.",
};

/** Lê `?next=` no pedido (dinâmico) e devolve o formulário já renderizado no servidor. */
async function SignInForm({ searchParams }: Pick<PageProps<"/entrar">, "searchParams">) {
  const { next, activado, motivo } = await searchParams;
  const nextPath = safeNextPath(Array.isArray(next) ? next[0] : next, "");
  const ended = typeof motivo === "string" ? SESSION_ENDED[motivo] : undefined;
  return (
    <div className="space-y-5">
      {activado === "1" && (
        <p role="status" className="flex items-start gap-2 rounded-2xl border border-success/30 bg-success/10 p-4 text-sm">
          <CheckCircle2Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          <span>
            <strong className="block">Password definida com sucesso.</strong>
            Entre com as suas credenciais e a password que acabou de definir.
          </span>
        </p>
      )}
      {ended && (
        <p role="status" className="flex items-start gap-2 rounded-2xl border bg-muted/50 p-4 text-sm">
          <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-blue" />
          <span>{ended}</span>
        </p>
      )}
      <LoginForm
        portalDemo={isPortalDemoEnabled()}
        contactPhones={FALLBACK_CONTACTS.phones}
        next={nextPath}
      />
    </div>
  );
}
