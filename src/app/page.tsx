import { LogInIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BrandLogo } from "@/components/layout/BrandLogo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { HeroCarousel } from "@/features/site/components/HeroCarousel";
import { HomeSections } from "@/features/site/components/HomeSections";
import { SiteMobileMenu } from "@/features/site/components/SiteMobileMenu";
import { HERO_IMAGE, SITE_SECTIONS, toParagraphs } from "@/features/site/content";
import { getCarouselActivities, getSiteContent } from "@/features/site/queries";

export const metadata: Metadata = {
  title: { absolute: "LADHA — Liga dos Amigos de Doentes Hematológicos de Angola" },
  description:
    "Associação cívica sem fins lucrativos que apoia as pessoas com hemofilia, outras coagulopatias e anemia falciforme, e as suas famílias, em Angola. Diagnosticar é cuidar!",
};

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
  const [site, activities] = await Promise.all([getSiteContent(), getCarouselActivities()]);
  const visible = SITE_SECTIONS.filter((s) => site[s.key].visible);
  const menu = visible
    .filter((s) => site[s.key].inMenu)
    .map((s) => ({ href: `#${s.anchor}`, label: site[s.key].menuLabel }));

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader menu={menu} />

      <main className="flex-1">
        <HeroCarousel
          image={HERO_IMAGE}
          tagline={site.tagline}
          title={site.hero.title}
          paragraphs={toParagraphs(site.hero.text)}
          primaryButton={site.hero.primaryButton}
          primaryHref={visible[0] ? `#${visible[0].anchor}` : null}
          secondaryButton={site.hero.secondaryButton}
          activities={activities}
        />
        <HomeSections site={site} />
      </main>

      <footer className="border-t bg-card/60">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <p>LADHA — Liga dos Amigos de Doentes Hematológicos de Angola</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {site.statutes.visible && site.statutes.documentUrl && (
              <a href={site.statutes.documentUrl} target="_blank" rel="noreferrer" className="hover:text-foreground hover:underline">
                Estatutos (PDF)
              </a>
            )}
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

/** Barra do topo flutuante e translúcida, por cima do carrossel. */
function SiteHeader({ menu }: { menu: Array<{ href: string; label: string }> }) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="relative mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 rounded-2xl border border-white/50 bg-white/70 px-3 shadow-lg shadow-black/10 backdrop-blur-md sm:px-4 dark:border-white/10 dark:bg-background/70">
        <BrandLogo href={ROUTES.home} />
        {menu.length > 0 && (
          <nav aria-label="Secções" className="hidden items-center gap-0.5 lg:flex">
            {menu.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full px-3 py-2 text-sm font-semibold text-foreground/75 transition-colors hover:bg-brand-wine/8 hover:text-brand-wine"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Link
            href={ROUTES.signIn}
            className="inline-flex items-center gap-2 rounded-full bg-brand-wine px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-wine-dark"
          >
            <LogInIcon className="size-4" /> Entrar
          </Link>
          <SiteMobileMenu items={menu} />
        </div>
      </div>
    </header>
  );
}

function HomeSkeleton() {
  return (
    <div className="flex min-h-svh flex-col" aria-busy aria-label="A carregar">
      <div className="relative h-[clamp(380px,50svh,560px)] bg-linear-to-br from-[#2a0716] via-brand-wine-dark to-brand-wine">
        <div className="absolute inset-x-3 top-3 mx-auto flex h-16 max-w-7xl items-center rounded-2xl bg-white/70 px-4 sm:inset-x-5 sm:top-4">
          <BrandLogo href={ROUTES.home} />
        </div>
        <div className="mx-auto flex h-full max-w-7xl items-center px-4 sm:px-6">
          <div className="w-full max-w-2xl space-y-5">
            <Skeleton className="h-7 w-48 rounded-full bg-white/20" />
            <Skeleton className="h-36 w-full rounded-2xl bg-white/15" />
            <Skeleton className="h-16 w-4/5 rounded-2xl bg-white/10" />
          </div>
        </div>
      </div>
    </div>
  );
}
