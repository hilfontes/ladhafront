"use client";

import Autoplay from "embla-carousel-autoplay";
import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon, MapPinIcon } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

import { Carousel, type CarouselApi, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { ACTIVITY_CATEGORY_LABEL } from "@/features/activities/constants";
import { formatActivityDates } from "@/lib/format";
import { cn } from "@/lib/utils";
import { activityPlace, HERO_IMAGE, isUpcomingActivity, type PublicActivity } from "../content";

interface SiteCarouselProps {
  /** Actividades em destaque com cartaz (GET /activities/carousel). */
  activities: PublicActivity[];
  /** Frase do cartão institucional, mostrado quando não há actividades. */
  tagline: string;
  className?: string;
}

const AUTOPLAY_DELAY_MS = 6_000;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Carrossel da página de entrada (painel escuro): as mesmas actividades em
 * destaque da página inicial, em cartões 16:9 montados a partir dos dados.
 */
export function SiteCarousel({ activities, tagline, className }: SiteCarouselProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const hasMultiple = activities.length > 1;
  const [plugins] = useState(() =>
    prefersReducedMotion() || !hasMultiple
      ? []
      : [Autoplay({ delay: AUTOPLAY_DELAY_MS, stopOnMouseEnter: true, stopOnInteraction: false })],
  );

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setSelectedIndex(api.selectedScrollSnap());
    api.on("select", onSelect).on("reInit", onSelect);
    return () => {
      api.off("select", onSelect).off("reInit", onSelect);
    };
  }, [api]);

  if (activities.length === 0) {
    return (
      <div className={cn("relative aspect-video overflow-hidden rounded-3xl ring-1 ring-white/15", className)}>
        <Image src={HERO_IMAGE} alt="" fill sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
        <div aria-hidden className="absolute inset-0 bg-linear-to-t from-[#2a0716]/90 via-[#2a0716]/40 to-transparent" />
        <p className="absolute inset-x-0 bottom-0 p-6 text-2xl font-bold text-white">{tagline}</p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <Carousel setApi={setApi} opts={{ loop: hasMultiple, align: "start" }} plugins={plugins} aria-label="Actividades da LADHA">
        <CarouselContent>
          {activities.map((activity, index) => (
            <CarouselItem key={activity.id} role="group" aria-roledescription="slide" aria-label={`${index + 1} de ${activities.length}`}>
              <ActivityCard activity={activity} priority={index === 0} />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {hasMultiple && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5" role="group" aria-label="Escolher actividade">
            {activities.map((activity, index) => (
              <button
                key={activity.id}
                type="button"
                onClick={() => api?.scrollTo(index)}
                aria-label={`Ver actividade ${index + 1}`}
                aria-current={index === selectedIndex}
                className={cn(
                  "h-2 rounded-full transition-all focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none",
                  index === selectedIndex ? "w-6 bg-white" : "w-2 bg-white/35 hover:bg-white/55",
                )}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <NavButton label="Actividade anterior" onClick={() => api?.scrollPrev()}>
              <ChevronLeftIcon className="size-4" />
            </NavButton>
            <NavButton label="Actividade seguinte" onClick={() => api?.scrollNext()}>
              <ChevronRightIcon className="size-4" />
            </NavButton>
          </div>
        </div>
      )}
    </div>
  );
}

/** Cartão 16:9: cartaz desfocado ao fundo, texto à esquerda e o cartaz à direita. */
function ActivityCard({ activity, priority }: { activity: PublicActivity; priority: boolean }) {
  const upcoming = isUpcomingActivity(activity);
  const place = activityPlace(activity);
  return (
    <div className="relative aspect-video overflow-hidden rounded-3xl ring-1 ring-white/15">
      <Image src={activity.posterUrl} alt="" fill sizes="(min-width: 1024px) 55vw, 100vw" className="scale-110 object-cover blur-2xl" aria-hidden />
      <div aria-hidden className="absolute inset-0 bg-linear-to-r from-[#2a0716]/95 via-[#4a0d2c]/85 to-[#4a0d2c]/50" />
      <div className="relative flex h-full items-center gap-5 p-6 xl:gap-8 xl:p-8">
        <div className="min-w-0 flex-1 space-y-3 text-white">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase ring-1 ring-white/25">
              {ACTIVITY_CATEGORY_LABEL[activity.category]}
            </span>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                upcoming ? "bg-brand-red text-white" : "bg-white/10 text-white/80 ring-1 ring-white/20",
              )}
            >
              {upcoming ? "Próxima actividade" : "Realizada"}
            </span>
          </div>
          <h2 className="line-clamp-3 text-xl leading-tight font-extrabold tracking-tight text-balance xl:text-2xl">
            {activity.title}
          </h2>
          <dl className="space-y-1 text-sm text-white/90">
            <div className="flex items-center gap-2">
              <dt className="sr-only">Data</dt>
              <CalendarDaysIcon aria-hidden className="size-4 shrink-0 text-[#ffb3c6]" />
              <dd className="font-medium">{formatActivityDates(activity.startsAt, activity.endsAt)}</dd>
            </div>
            {place && (
              <div className="flex items-center gap-2">
                <dt className="sr-only">Local</dt>
                <MapPinIcon aria-hidden className="size-4 shrink-0 text-[#ffb3c6]" />
                <dd className="truncate">{place}</dd>
              </div>
            )}
          </dl>
        </div>
        <div className="relative aspect-[4/5] h-[88%] shrink-0 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/20">
          <Image
            src={activity.posterUrl}
            alt={`Cartaz: ${activity.title}`}
            fill
            sizes="260px"
            preload={priority}
            className="object-cover"
          />
        </div>
      </div>
    </div>
  );
}

function NavButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:ring-3 focus-visible:ring-white/50 focus-visible:outline-none"
    >
      {children}
    </button>
  );
}
