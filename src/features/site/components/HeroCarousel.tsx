"use client";

import Autoplay from "embla-carousel-autoplay";
import { ArrowRightIcon, CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon, LogInIcon, MapPinIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Fragment, useEffect, useState } from "react";

import { Carousel, type CarouselApi, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { ROUTES } from "@/constants/routes";
import { ACTIVITY_CATEGORY_LABEL } from "@/features/activities/constants";
import { formatActivityDates } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PublicActivity } from "../content";

interface HeroCarouselProps {
  image: string;
  tagline: string;
  title: string;
  /** Parágrafos do texto de apresentação. */
  paragraphs: string[];
  primaryButton: string;
  /** Âncora da primeira secção visível (sem ela, não há botão principal). */
  primaryHref: string | null;
  secondaryButton: string;
  /** Actividades em destaque com cartaz (ver GET /activities/carousel). */
  activities: PublicActivity[];
}

const AUTOPLAY_DELAY_MS = 7_000;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Carrossel em toda a largura da página inicial: o primeiro slide é o destaque
 * (título e botões editáveis); os seguintes são as actividades em destaque,
 * montadas a partir dos dados (cartaz, título, data e local) — uma actividade
 * nova publicada com cartaz entra sozinha.
 * O menu do site fica por cima (translúcido).
 */
export function HeroCarousel({
  image,
  tagline,
  title,
  paragraphs,
  primaryButton,
  primaryHref,
  secondaryButton,
  activities,
}: HeroCarouselProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [selected, setSelected] = useState(0);
  const [plugins] = useState(() =>
    prefersReducedMotion() ? [] : [Autoplay({ delay: AUTOPLAY_DELAY_MS, stopOnMouseEnter: true, stopOnInteraction: false })],
  );
  const total = activities.length + 1;

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setSelected(api.selectedScrollSnap());
    api.on("select", onSelect).on("reInit", onSelect);
    return () => {
      api.off("select", onSelect).off("reInit", onSelect);
    };
  }, [api]);

  return (
    <section aria-label="Destaques da LADHA" className="relative isolate bg-[#2a0716]">
      <Carousel setApi={setApi} opts={{ loop: total > 1 }} plugins={plugins}>
        <CarouselContent className="ml-0">
          <CarouselItem role="group" aria-roledescription="slide" aria-label={`1 de ${total}`} className="pl-0">
            <div className="relative flex min-h-[clamp(380px,50svh,560px)] overflow-hidden">
              <Image src={image} alt="" fill preload sizes="100vw" className="object-cover" />
              <div
                aria-hidden
                className="absolute inset-0 bg-linear-to-r from-[#2a0716]/90 via-[#4a0d2c]/65 to-[#4a0d2c]/10"
              />
              <div aria-hidden className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-black/45 to-transparent" />
              <div className="relative mx-auto flex w-full max-w-7xl items-center px-4 pt-24 pb-12 sm:px-6">
                <div className="max-w-3xl space-y-4 text-white">
                  <p className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1 text-sm font-semibold ring-1 ring-white/25 backdrop-blur-sm">
                    <span aria-hidden className="size-2 rounded-full bg-brand-red" />
                    {tagline}
                  </p>
                  <h1 className="max-w-2xl text-3xl leading-[1.08] font-extrabold tracking-tight text-balance drop-shadow-sm sm:text-4xl 2xl:text-5xl">
                    <Highlighted text={title} />
                  </h1>
                  {paragraphs.map((paragraph) => (
                    <p key={paragraph} className="hidden max-w-2xl text-base text-white/85 sm:block lg:text-lg">
                      {paragraph}
                    </p>
                  ))}
                  <div className="flex flex-wrap gap-3 pt-1">
                    {primaryHref && (
                      <a
                        href={primaryHref}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-brand-wine shadow-sm transition-colors hover:bg-white/90"
                      >
                        {primaryButton} <ArrowRightIcon className="size-4" />
                      </a>
                    )}
                    <Link
                      href={ROUTES.signIn}
                      className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/40 backdrop-blur-sm transition-colors hover:bg-white/20"
                    >
                      <LogInIcon className="size-4" /> {secondaryButton}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </CarouselItem>

          {activities.map((activity, index) => (
            <CarouselItem
              key={activity.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 2} de ${total}`}
              className="pl-0"
            >
              <ActivitySlide activity={activity} />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {total > 1 && (
        <>
          <ArrowButton label="Destaque anterior" side="left" onClick={() => api?.scrollPrev()}>
            <ChevronLeftIcon className="size-5" />
          </ArrowButton>
          <ArrowButton label="Destaque seguinte" side="right" onClick={() => api?.scrollNext()}>
            <ChevronRightIcon className="size-5" />
          </ArrowButton>
          <div
            className="absolute inset-x-0 bottom-5 flex justify-center gap-2"
            role="group"
            aria-label="Escolher destaque"
          >
            {Array.from({ length: total }, (_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => api?.scrollTo(index)}
                aria-label={`Ver destaque ${index + 1}`}
                aria-current={index === selected}
                className={cn(
                  "h-2 rounded-full transition-all focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none",
                  index === selected ? "w-7 bg-white" : "w-2 bg-white/45 hover:bg-white/70",
                )}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function ArrowButton({
  label,
  side,
  onClick,
  children,
}: {
  label: string;
  side: "left" | "right";
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "absolute top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/20 text-white ring-1 ring-white/30 backdrop-blur-sm transition-colors hover:bg-black/35 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none sm:flex",
        side === "left" ? "left-3 lg:left-5" : "right-3 lg:right-5",
      )}
    >
      {children}
    </button>
  );
}

/** Slide de uma actividade: cartaz desfocado ao fundo, texto à esquerda e o cartaz à direita. */
function ActivitySlide({ activity }: { activity: PublicActivity }) {
  const upcoming = activity.status !== "COMPLETED";
  const place = activity.location.includes(activity.city) || !activity.city
    ? activity.location
    : `${activity.location} · ${activity.city}`;
  return (
    <div className="relative h-full min-h-[clamp(380px,50svh,560px)] overflow-hidden">
      <Image src={activity.posterUrl} alt="" fill sizes="100vw" className="scale-110 object-cover blur-2xl" aria-hidden />
      <div aria-hidden className="absolute inset-0 bg-linear-to-r from-[#2a0716]/95 via-[#4a0d2c]/85 to-[#4a0d2c]/55" />
      <div className="relative mx-auto flex h-full w-full max-w-7xl items-center gap-8 px-4 pt-24 pb-14 sm:px-6 lg:gap-14">
        <div className="min-w-0 flex-1 space-y-4 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide uppercase ring-1 ring-white/25">
              {ACTIVITY_CATEGORY_LABEL[activity.category]}
            </span>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold",
                upcoming ? "bg-brand-red text-white" : "bg-white/10 text-white/80 ring-1 ring-white/20",
              )}
            >
              {upcoming ? "Próxima actividade" : "Realizada"}
            </span>
          </div>
          <h2 className="max-w-2xl text-3xl leading-tight font-extrabold tracking-tight text-balance sm:text-4xl">
            {activity.title}
          </h2>
          <dl className="space-y-1.5 text-sm text-white/90 sm:text-base">
            <div className="flex items-center gap-2">
              <dt className="sr-only">Data</dt>
              <CalendarDaysIcon aria-hidden className="size-4 shrink-0 text-[#ffb3c6]" />
              <dd className="font-medium">{formatActivityDates(activity.startsAt, activity.endsAt)}</dd>
            </div>
            {place && (
              <div className="flex items-center gap-2">
                <dt className="sr-only">Local</dt>
                <MapPinIcon aria-hidden className="size-4 shrink-0 text-[#ffb3c6]" />
                <dd>{place}</dd>
              </div>
            )}
          </dl>
          {upcoming && (
            <Link
              href={ROUTES.portal.activity(activity.id)}
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-wine shadow-sm transition-colors hover:bg-white/90"
            >
              Ver no portal do associado <ArrowRightIcon className="size-4" />
            </Link>
          )}
        </div>
        <div className="relative hidden aspect-[4/5] h-[min(78%,420px)] shrink-0 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/20 sm:block">
          <Image src={activity.posterUrl} alt={`Cartaz: ${activity.title}`} fill sizes="340px" className="object-cover" />
        </div>
      </div>
    </div>
  );
}

/** Palavras entre *asteriscos* ficam realçadas. */
function Highlighted({ text }: { text: string }) {
  return text.split(/(\*[^*]+\*)/g).map((part, index) =>
    part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
      <span key={index} className="text-[#ffb3c6]">
        {part.slice(1, -1)}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}
