import {
  ArrowRightIcon,
  CalendarHeartIcon,
  EyeIcon,
  GraduationCapIcon,
  HandHeartIcon,
  HeartHandshakeIcon,
  LogInIcon,
  type LucideIcon,
  MegaphoneIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StarIcon,
  StethoscopeIcon,
  TargetIcon,
  UsersIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";

import { BrandLogo } from "@/components/layout/BrandLogo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { SiteCarousel } from "@/features/site/components/SiteCarousel";
import { SiteContacts, SiteContactsSkeleton } from "@/features/site/components/SiteContacts";
import { SITE_SECTIONS, SITE_SLIDES, type SiteContent, toParagraphs } from "@/features/site/content";
import { getSiteContent } from "@/features/site/queries";

export const metadata: Metadata = {
  title: { absolute: "LADHA — Liga dos Amigos de Doentes Hematológicos de Angola" },
  description:
    "Associação que apoia doentes com doenças do sangue e as suas famílias em Angola: formação, sensibilização e apoio. Diagnosticar é cuidar!",
};

/** Ícones dos blocos, pela posição (1.º bloco, 2.º bloco, …). */
const PILLAR_ICONS: LucideIcon[] = [TargetIcon, EyeIcon, HeartHandshakeIcon, StarIcon, ShieldCheckIcon, SparklesIcon];
const ACTION_ICONS: LucideIcon[] = [
  GraduationCapIcon,
  MegaphoneIcon,
  HandHeartIcon,
  StethoscopeIcon,
  UsersIcon,
  CalendarHeartIcon,
];

const anchorOf = (key: (typeof SITE_SECTIONS)[number]["key"]) => SITE_SECTIONS.find((s) => s.key === key)!.anchor;

/**
 * Página inicial pública da LADHA (site institucional + acesso ao login).
 * Os textos e o menu vêm de Configurações → Organização (UC-19).
 */
export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const site = await getSiteContent();
  const visible = SITE_SECTIONS.filter((s) => site[s.key].visible);
  const firstSection = visible[0];

  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-backdrop-filter:bg-background/70">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <BrandLogo href={ROUTES.home} />
          {visible.length > 0 && (
            <nav aria-label="Secções" className="hidden items-center gap-1 md:flex">
              {visible.map((section) => (
                <a
                  key={section.key}
                  href={`#${section.anchor}`}
                  className="rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {site[section.key].menuLabel}
                </a>
              ))}
            </nav>
          )}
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
                {site.tagline}
              </p>
              <h1 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
                <Highlighted text={site.hero.title} />
              </h1>
              {toParagraphs(site.hero.text).map((paragraph) => (
                <p key={paragraph} className="max-w-xl text-lg text-muted-foreground">
                  {paragraph}
                </p>
              ))}
              <div className="flex flex-wrap gap-3">
                {firstSection && (
                  <a
                    href={`#${firstSection.anchor}`}
                    className="inline-flex items-center gap-2 rounded-full bg-brand-wine px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-wine-dark"
                  >
                    {site.hero.primaryButton} <ArrowRightIcon className="size-4" />
                  </a>
                )}
                <Link
                  href={ROUTES.signIn}
                  className="inline-flex items-center gap-2 rounded-full border bg-card px-5 py-3 text-sm font-semibold transition-colors hover:bg-muted"
                >
                  <LogInIcon className="size-4" /> {site.hero.secondaryButton}
                </Link>
              </div>
            </div>
            <SiteCarousel slides={SITE_SLIDES} priority sizes="(min-width: 1024px) 58vw, 100vw" />
          </div>
        </section>

        {visible.map((section, index) => {
          const shaded = index % 2 === 0;
          switch (section.key) {
            case "about":
              return <AboutSection key="about" site={site} shaded={shaded} />;
            case "pillars":
              return <PillarsSection key="pillars" site={site} shaded={shaded} />;
            case "actions":
              return <ActionsSection key="actions" site={site} shaded={shaded} />;
            case "contacts":
              return <ContactsSection key="contacts" site={site} shaded={shaded} />;
          }
        })}
      </main>

      <footer className="border-t bg-card/50">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <p>LADHA — Liga dos Amigos de Doentes Hematológicos de Angola</p>
          <div className="flex items-center gap-4">
            <Link href={ROUTES.verifyReceipt} className="hover:text-foreground hover:underline">
              Verificar recibo
            </Link>
            <Link href={ROUTES.signIn} className="font-semibold text-brand-wine hover:underline">
              {site.hero.secondaryButton}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

type SectionProps = { site: SiteContent; shaded: boolean };

function Section({
  id,
  shaded,
  className,
  children,
}: {
  id: string;
  shaded: boolean;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-20 border-t ${shaded ? "bg-card/50" : ""}`}>
      <div className={`mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-20 ${className}`}>{children}</div>
    </section>
  );
}

function SectionHeading({ id, eyebrow, title }: { id: string; eyebrow: string; title: string }) {
  return (
    <>
      {eyebrow && <SectionEyebrow>{eyebrow}</SectionEyebrow>}
      <h2 id={`${id}-title`} className="text-3xl font-bold tracking-tight sm:text-4xl">
        {title}
      </h2>
    </>
  );
}

function AboutSection({ site, shaded }: SectionProps) {
  const id = anchorOf("about");
  const { about } = site;
  const hasQuote = about.quote !== "";
  return (
    <Section id={id} shaded={shaded} className={`grid gap-10 ${hasQuote ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" : ""}`}>
      <div className="space-y-5">
        <SectionHeading id={id} eyebrow={about.eyebrow} title={about.title} />
        {toParagraphs(about.lead).map((paragraph) => (
          <p key={paragraph} className="text-lg text-foreground/90">
            {paragraph}
          </p>
        ))}
        {toParagraphs(about.body).map((paragraph) => (
          <p key={paragraph} className="text-muted-foreground">
            {paragraph}
          </p>
        ))}
      </div>
      {hasQuote && (
        <figure className="flex flex-col justify-between gap-6 rounded-3xl bg-linear-to-br from-[#4a0d2c] via-brand-wine-dark to-brand-wine p-8 text-white shadow-sm">
          <blockquote className="text-2xl leading-snug font-semibold text-balance">“{about.quote}”</blockquote>
          {about.quoteCaption && <figcaption className="text-sm text-white/75">{about.quoteCaption}</figcaption>}
        </figure>
      )}
    </Section>
  );
}

function PillarsSection({ site, shaded }: SectionProps) {
  const id = anchorOf("pillars");
  const { pillars } = site;
  return (
    <Section id={id} shaded={shaded} className="space-y-10">
      <div className="max-w-2xl space-y-3">
        <SectionHeading id={id} eyebrow={pillars.eyebrow} title={pillars.title} />
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {pillars.items.map((pillar, index) => {
          const Icon = PILLAR_ICONS[index % PILLAR_ICONS.length];
          return (
            <article key={index} className="space-y-3 rounded-3xl border bg-card p-6 shadow-xs">
              <span aria-hidden className="flex size-12 items-center justify-center rounded-2xl bg-brand-wine/10 text-brand-wine">
                <Icon className="size-6" />
              </span>
              <h3 className="text-xl font-bold">{pillar.title}</h3>
              {toParagraphs(pillar.text).map((paragraph) => (
                <p key={paragraph} className="text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </article>
          );
        })}
      </div>
    </Section>
  );
}

function ActionsSection({ site, shaded }: SectionProps) {
  const id = anchorOf("actions");
  const { actions } = site;
  return (
    <Section id={id} shaded={shaded} className="space-y-10">
      <div className="max-w-2xl space-y-3">
        <SectionHeading id={id} eyebrow={actions.eyebrow} title={actions.title} />
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {actions.items.map((action, index) => {
          const Icon = ACTION_ICONS[index % ACTION_ICONS.length];
          return (
            <article key={index} className="flex gap-4">
              <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-blue/10 text-brand-blue">
                <Icon className="size-6" />
              </span>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold">{action.title}</h3>
                {toParagraphs(action.text).map((paragraph) => (
                  <p key={paragraph} className="text-muted-foreground">
                    {paragraph}
                  </p>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      {actions.ctaTitle && (
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-linear-to-r from-brand-blue to-[#0b3f7a] p-8 text-white sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h3 className="text-2xl font-bold">{actions.ctaTitle}</h3>
            {actions.ctaText && <p className="text-white/85">{actions.ctaText}</p>}
          </div>
          {actions.ctaButton && site.contacts.visible && (
            <a
              href={`#${anchorOf("contacts")}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-brand-blue transition-colors hover:bg-white/90"
            >
              {actions.ctaButton} <ArrowRightIcon className="size-4" />
            </a>
          )}
        </div>
      )}
    </Section>
  );
}

function ContactsSection({ site, shaded }: SectionProps) {
  const id = anchorOf("contacts");
  const { contacts } = site;
  return (
    <Section id={id} shaded={shaded} className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
      <div className="space-y-3">
        <SectionHeading id={id} eyebrow={contacts.eyebrow} title={contacts.title} />
        {toParagraphs(contacts.text).map((paragraph) => (
          <p key={paragraph} className="text-muted-foreground">
            {paragraph}
          </p>
        ))}
      </div>
      <Suspense fallback={<SiteContactsSkeleton />}>
        <SiteContacts />
      </Suspense>
    </Section>
  );
}

/** Palavras entre *asteriscos* ficam na cor da LADHA. */
function Highlighted({ text }: { text: string }) {
  return text.split(/(\*[^*]+\*)/g).map((part, index) =>
    part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
      <span key={index} className="text-brand-wine">
        {part.slice(1, -1)}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-semibold tracking-widest text-brand-wine uppercase">{children}</p>;
}

function HomeSkeleton() {
  return (
    <div className="flex min-h-svh flex-col" aria-busy aria-label="A carregar">
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <BrandLogo href={ROUTES.home} />
          <Link
            href={ROUTES.signIn}
            className="inline-flex items-center gap-2 rounded-full bg-brand-wine px-4 py-2 text-sm font-semibold text-white shadow-sm"
          >
            <LogInIcon className="size-4" /> Entrar
          </Link>
        </div>
      </header>
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-20">
        <div className="space-y-5">
          <Skeleton className="h-7 w-48 rounded-full" />
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-16 w-4/5 rounded-2xl" />
        </div>
        <Skeleton className="aspect-[16/9] w-full rounded-3xl" />
      </div>
    </div>
  );
}
