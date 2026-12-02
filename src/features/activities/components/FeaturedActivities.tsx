import { CalendarPlusIcon } from "lucide-react";
import { connection } from "next/server";

import { SectionError } from "@/components/feedback/SectionError";
import { Skeleton } from "@/components/ui/skeleton";
import { logger } from "@/lib/logger";
import { getFeaturedActivities } from "../queries/get-featured-activities";
import type { Activity } from "../schemas/activity.schema";
import { ActivityCarousel } from "./ActivityCarousel";

/** Carrossel de actividades em destaque — Server Component (dados frescos). */
export async function FeaturedActivities() {
  // Fora do try: na pré-renderização isto suspende e o React trata-o.
  await connection();

  let activities: Activity[];
  try {
    activities = await getFeaturedActivities();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load featured activities");
    return <SectionError title="Não foi possível carregar as actividades." />;
  }

  if (activities.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed bg-card px-6 py-12 text-center">
        <CalendarPlusIcon className="size-7 text-brand-wine" />
        <p className="font-medium">Sem actividades em destaque</p>
        <p className="text-sm text-muted-foreground">As próximas actividades publicadas aparecem aqui.</p>
      </div>
    );
  }

  return <ActivityCarousel activities={activities} />;
}

export function FeaturedActivitiesSkeleton() {
  return (
    <div className="space-y-3" aria-busy aria-label="A carregar actividades">
      <div className="grid overflow-hidden rounded-3xl border bg-card md:grid-cols-[5fr_7fr]">
        <Skeleton className="h-56 rounded-none md:h-80" />
        <div className="space-y-4 p-6">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-2 w-full" />
        </div>
      </div>
    </div>
  );
}
