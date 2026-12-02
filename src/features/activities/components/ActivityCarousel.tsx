"use client";

import Autoplay from "embla-carousel-autoplay";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { Carousel, type CarouselApi, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
import type { Activity } from "../schemas/activity.schema";
import { ActivitySlide } from "./ActivitySlide";

interface ActivityCarouselProps {
  activities: Activity[];
  className?: string;
}

const AUTOPLAY_DELAY_MS = 6_000;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ActivityCarousel({ activities, className }: ActivityCarouselProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [selectedIndex, setSelectedIndex] = useState(0);
  // Criado uma vez; sem avanço automático para quem pediu menos movimento.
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

  const hasMultiple = activities.length > 1;

  return (
    <div className={cn("space-y-3", className)}>
      <Carousel
        setApi={setApi}
        opts={{ loop: hasMultiple, align: "start" }}
        plugins={plugins}
        aria-label="Actividades em destaque"
      >
        <CarouselContent>
          {activities.map((activity, index) => (
            <CarouselItem
              key={activity.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} de ${activities.length}: ${activity.title}`}
            >
              <ActivitySlide activity={activity} priority={index === 0} />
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
                aria-label={`Ver ${activity.title}`}
                aria-current={index === selectedIndex}
                className={cn(
                  "h-2 rounded-full transition-all focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  index === selectedIndex ? "w-6 bg-brand-wine" : "w-2 bg-foreground/20 hover:bg-foreground/35",
                )}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <CarouselNavButton label="Actividade anterior" onClick={() => api?.scrollPrev()}>
              <ChevronLeftIcon className="size-4" />
            </CarouselNavButton>
            <CarouselNavButton label="Actividade seguinte" onClick={() => api?.scrollNext()}>
              <ChevronRightIcon className="size-4" />
            </CarouselNavButton>
          </div>
        </div>
      )}
    </div>
  );
}

function CarouselNavButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-9 items-center justify-center rounded-full border bg-card transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      {children}
    </button>
  );
}
