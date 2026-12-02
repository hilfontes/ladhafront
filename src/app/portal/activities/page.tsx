import { CalendarDaysIcon, InboxIcon, MapPinIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { ActivityStatusBadge } from "@/features/activities/components/ActivityStatusBadge";
import { ActivityVisual } from "@/features/activities/components/ActivityVisual";
import { getPortalActivities } from "@/features/activities/queries/activities.queries";
import type { Activity } from "@/features/activities/schemas/activity.schema";
import { formatActivityDates, formatKz } from "@/lib/format";
import { logger } from "@/lib/logger";
import { getPortalMemberId } from "@/lib/portal-session";

export const metadata: Metadata = { title: "Actividades" };

/** UC-15 — Actividades (ECR-21): publicadas e com vendas encerradas, por data. */
export default function PortalActivitiesPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Actividades</h1>
        <p className="text-sm text-muted-foreground">Compre aqui os ingressos para as actividades da LADHA.</p>
      </div>
      <Suspense
        fallback={
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-72 rounded-2xl" />
            <Skeleton className="h-72 rounded-2xl" />
          </div>
        }
      >
        <ActivitiesList />
      </Suspense>
    </div>
  );
}

async function ActivitiesList() {
  await connection();
  if (!(await getPortalMemberId())) redirect(ROUTES.portal.signIn);
  let activities: Activity[];
  try {
    activities = await getPortalActivities();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load portal activities");
    return <SectionError title="Não foi possível carregar as actividades." />;
  }
  if (activities.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
        <InboxIcon className="size-7 text-muted-foreground" />
        <p className="font-medium">Não há actividades com ingressos de momento</p>
        <p className="text-sm text-muted-foreground">As novas actividades aparecem aqui quando forem publicadas.</p>
      </div>
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {activities.map((activity) => (
        <li key={activity.id}>
          <ActivityCard activity={activity} />
        </li>
      ))}
    </ul>
  );
}

function ActivityCard({ activity }: { activity: Activity }) {
  return (
    <Link
      href={ROUTES.portal.activity(activity.id)}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-xs transition-shadow hover:shadow-md"
    >
      <ActivityVisual activity={activity} className="aspect-[16/10] w-full" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <ActivityStatusBadge activity={activity} className="w-fit" />
        <h2 className="text-lg leading-snug font-bold group-hover:text-primary">{activity.title}</h2>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarDaysIcon className="size-4 shrink-0" /> {formatActivityDates(activity.startsAt, activity.endsAt)}
        </p>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPinIcon className="size-4 shrink-0" />
          <span className="truncate">{[activity.location, activity.city].filter(Boolean).join(", ")}</span>
        </p>
        {activity.lowestPrice !== null && (
          <p className="mt-auto pt-1 text-sm">
            {activity.ticketTypes.filter((t) => t.active).every((t) => t.price === 0) ? (
              <span className="font-semibold text-success">Gratuito</span>
            ) : activity.lowestPrice === 0 ? (
              <>
                desde <span className="font-semibold text-success">gratuito</span>
              </>
            ) : (
              <>
                a partir de <span className="font-bold">{formatKz(activity.lowestPrice)}</span>
              </>
            )}
          </p>
        )}
      </div>
    </Link>
  );
}
