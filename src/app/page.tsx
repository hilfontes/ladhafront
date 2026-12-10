import {
  ArrowRightIcon,
  EyeIcon,
  GraduationCapIcon,
  HandHeartIcon,
  HeartHandshakeIcon,
  LogInIcon,
  MegaphoneIcon,
  TargetIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BrandLogo } from "@/components/layout/BrandLogo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { ROUTES } from "@/constants/routes";
import { SiteCarousel } from "@/features/site/components/SiteCarousel";
import { SiteContacts, SiteContactsSkeleton } from "@/features/site/components/SiteContacts";
import { ABOUT, ACTIONS, PILLARS, SITE_SLIDES, SITE_TAGLINE } from "@/features/site/content";

export const metadata: Metadata = {
  title: { absolute: "LADHA — Liga dos Amigos de Doentes Hematológicos de Angola" },
  description:
    "Associação que apoia doentes com doenças do sangue e as suas famílias em Angola: formação, sensibilização e apoio. Diagnosticar é cuidar!",
};

const NAV = [
  { href: "#quem-somos", label: "Quem somos" },
  { href: "#missao", label: "Missão" },
  { href: "#o-que-fazemos", label: "O que fazemos" },
  { href: "#contactos", label: "Contactos" },
];

const PILLAR_ICONS = { mission: TargetIcon, vision: EyeIcon, values: HeartHandshakeIcon } as const;
const ACTION_ICONS = { training: GraduationCapIcon, awareness: MegaphoneIcon, support: HandHeartIcon } as const;

/** Página inicial pública da LADHA (site institucional + acesso ao login). */
export default function HomePage() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-backdrop-filter:bg-background/70">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <BrandLogo href={ROUTES.home} />
          <nav aria-label="Secções" className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href={ROUTES.signIn}
              className="inline-flex items-center gap-2 rounded-full bg-brand-wine px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-wine-dark"
            >
              <LogInIcon className="size-4" /> Entrar
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Destaque */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 size-[32rem] rounded-full bg-brand-wine/10 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-40 size-[28rem] rounded-full bg-brand-blue/10 blur-3xl" />
          <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-20">
            <div className="space-y-6">
              <p className="inline-flex items-center gap-2 rounded-full bg-brand-red/10 px-3 py-1 text-sm font-semibold text-brand-red">
                <span aria-hidden className="size-2 rounded-full bg-brand-red" />
                {SITE_TAGLINE}
              </p>
              <h1 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
                Liga dos Amigos de Doentes <span className="text-brand-wine">Hematológicos</span> de Angola
              </h1>
              <p className="max-w-xl text-lg text-muted-foreground">
                Apoiamos as pessoas com doenças do sangue e as suas famílias, e trabalhamos com os profissionais de
                saúde por um diagnóstico mais precoce em todo o país.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#quem-somos"
                  className="inline-flex items-center gap-2 rounded-full bg-brand-wine px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-wine-dark"
                >
                  Conheça a LADHA <ArrowRightIcon className="size-4" />
                </a>
                <Link
                  href={ROUTES.signIn}
                  className="inline-flex items-center gap-2 rounded-full border bg-card px-5 py-3 text-sm font-semibold transition-colors hover:bg-muted"
                >
                  <LogInIcon className="size-4" /> Área reservada
                </Link>
              </div>
            </div>
            <SiteCarousel slides={SITE_SLIDES} priority sizes="(min-width: 1024px) 58vw, 100vw" />
          </div>
        </section>

        {/* Quem somos */}
        <section id="quem-somos" aria-labelledby="quem-somos-title" className="scroll-mt-20 border-t bg-card/50">
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:py-20">
            <div className="space-y-5">
              <SectionEyebrow>A associação</SectionEyebrow>
              <h2 id="quem-somos-title" className="text-3xl font-bold tracking-tight sm:text-4xl">
                {ABOUT.title}
              </h2>
              <p className="text-lg text-foreground/90">{ABOUT.lead}</p>
              {ABOUT.paragraphs.map((paragraph) => (
                <p key={paragraph} className="text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </div>
            <figure className="flex flex-col justify-between gap-6 rounded-3xl bg-linear-to-br from-[#4a0d2c] via-brand-wine-dark to-brand-wine p-8 text-white shadow-sm">
              <blockquote className="text-2xl leading-snug font-semibold text-balance">
                “Um diagnóstico precoce muda o curso da doença. Por isso, diagnosticar é cuidar.”
              </blockquote>
              <figcaption className="text-sm text-white/75">LADHA · Sede no Hospital Pediátrico David Bernardino, Luanda</figcaption>
            </figure>
          </div>
        </section>

        {/* Missão, visão e valores */}
        <section id="missao" aria-labelledby="missao-title" className="scroll-mt-20 border-t">
          <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-16 sm:px-6 lg:py-20">
            <div className="max-w-2xl space-y-3">
              <SectionEyebrow>O que nos move</SectionEyebrow>
              <h2 id="missao-title" className="text-3xl font-bold tracking-tight sm:text-4xl">
                Missão, visão e valores
              </h2>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {PILLARS.map((pillar) => {
                const Icon = PILLAR_ICONS[pillar.key];
                return (
                  <article key={pillar.key} className="space-y-3 rounded-3xl border bg-card p-6 shadow-xs">
                    <span aria-hidden className="flex size-12 items-center justify-center rounded-2xl bg-brand-wine/10 text-brand-wine">
                      <Icon className="size-6" />
                    </span>
                    <h3 className="text-xl font-bold">{pillar.title}</h3>
                    <p className="text-muted-foreground">{pillar.text}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* O que fazemos */}
        <section id="o-que-fazemos" aria-labelledby="o-que-fazemos-title" className="scroll-mt-20 border-t bg-card/50">
          <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-16 sm:px-6 lg:py-20">
            <div className="max-w-2xl space-y-3">
              <SectionEyebrow>Actividades</SectionEyebrow>
              <h2 id="o-que-fazemos-title" className="text-3xl font-bold tracking-tight sm:text-4xl">
                O que fazemos
              </h2>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {ACTIONS.map((action) => {
                const Icon = ACTION_ICONS[action.key];
                return (
                  <article key={action.key} className="flex gap-4">
                    <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-blue/10 text-brand-blue">
                      <Icon className="size-6" />
                    </span>
                    <div className="space-y-1.5">
                      <h3 className="text-lg font-bold">{action.title}</h3>
                      <p className="text-muted-foreground">{action.text}</p>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-linear-to-r from-brand-blue to-[#0b3f7a] p-8 text-white sm:flex-row sm:items-center">
              <div className="space-y-1">
                <h3 className="text-2xl font-bold">Junte-se à LADHA</h3>
                <p className="text-white/85">Torne-se associado e ajude-nos a chegar a mais doentes e famílias.</p>
              </div>
              <a
                href="#contactos"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-brand-blue transition-colors hover:bg-white/90"
              >
                Fale connosco <ArrowRightIcon className="size-4" />
              </a>
            </div>
          </div>
        </section>

        {/* Contactos */}
        <section id="contactos" aria-labelledby="contactos-title" className="scroll-mt-20 border-t">
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:py-20">
            <div className="space-y-3">
              <SectionEyebrow>Fale connosco</SectionEyebrow>
              <h2 id="contactos-title" className="text-3xl font-bold tracking-tight sm:text-4xl">
                Contactos
              </h2>
              <p className="text-muted-foreground">
                Para se tornar associado, pedir apoio ou saber mais sobre as nossas actividades, visite-nos ou
                contacte-nos.
              </p>
            </div>
            <Suspense fallback={<SiteContactsSkeleton />}>
              <SiteContacts />
            </Suspense>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card/50">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <p>LADHA — Liga dos Amigos de Doentes Hematológicos de Angola</p>
          <div className="flex items-center gap-4">
            <Link href={ROUTES.verifyReceipt} className="hover:text-foreground hover:underline">
              Verificar recibo
            </Link>
            <Link href={ROUTES.signIn} className="font-semibold text-brand-wine hover:underline">
              Área reservada
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-semibold tracking-widest text-brand-wine uppercase">{children}</p>;
}
