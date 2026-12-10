"use client";

import Autoplay from "embla-carousel-autoplay";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

import { Carousel, type CarouselApi, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
import type { SiteSlide } from "../content";

interface SiteCarouselProps {
  slides: SiteSlide[];
  /** "onDark" para fundos escuros (painel do login). */
  tone?: "default" | "onDark";
  /** Carregar a primeira imagem com prioridade (LCP). */
  priority?: boolean;
  sizes?: string;
  className?: string;
}

const AUTOPLAY_DELAY_MS = 6_000;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Carrossel de banners do site — mesmo comportamento do carrossel do dashboard. */
export function SiteCarousel({ slides, tone = "default", priority = false, sizes, className }: SiteCarouselProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [plugins] = useState(() =>
    prefersReducedMotion() ? [] : [Autoplay({ delay: AUTOPLAY_DELAY_MS, stopOnMouseEnter: true, stopOnInteraction: false })],
  );

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setSelectedIndex(api.selectedScrollSnap());
    api.on("select", onSelect).on("reInit", onSelect);
    return () => {
      api.off("select", onSelect).off("reInit", onSelect);
    };
  }, [api]);

  const onDark = tone === "onDark";
  const hasMultiple = slides.length > 1;

  return (
    <div className={cn("space-y-3", className)}>
      <Carousel setApi={setApi} opts={{ loop: hasMultiple, align: "start" }} plugins={plugins} aria-label="Destaques da LADHA">
        <CarouselContent>
          {slides.map((slide, index) => (
            <CarouselItem key={slide.src} role="group" aria-roledescription="slide" aria-label={`${index + 1} de ${slides.length}`}>
              <div
                className={cn(
                  "relative aspect-video overflow-hidden rounded-3xl shadow-sm",
                  onDark ? "ring-1 ring-white/15" : "border bg-card",
                )}
              >
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  sizes={sizes ?? "(min-width: 1280px) 1200px, 100vw"}
                  preload={priority && index === 0}
                  className="object-cover"
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {hasMultiple && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5" role="group" aria-label="Escolher destaque">
            {slides.map((slide, index) => (
              <button
                key={slide.src}
                type="button"
                onClick={() => api?.scrollTo(index)}
                aria-label={`Ver destaque ${index + 1}`}
                aria-current={index === selectedIndex}
                className={cn(
                  "h-2 rounded-full transition-all focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  index === selectedIndex
                    ? onDark
                      ? "w-6 bg-white"
                      : "w-6 bg-brand-wine"
                    : onDark
                      ? "w-2 bg-white/35 hover:bg-white/55"
                      : "w-2 bg-foreground/20 hover:bg-foreground/35",
                )}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <NavButton label="Destaque anterior" onDark={onDark} onClick={() => api?.scrollPrev()}>
              <ChevronLeftIcon className="size-4" />
            </NavButton>
            <NavButton label="Destaque seguinte" onDark={onDark} onClick={() => api?.scrollNext()}>
              <ChevronRightIcon className="size-4" />
            </NavButton>
          </div>
        </div>
      )}
    </div>
  );
}

function NavButton({
  label,
  onDark,
  onClick,
  children,
}: {
  label: string;
  onDark: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex size-9 items-center justify-center rounded-full border transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        onDark ? "border-white/25 bg-white/10 text-white hover:bg-white/20" : "bg-card hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}
