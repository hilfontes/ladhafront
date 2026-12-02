import { ArrowRightIcon, CalendarDaysIcon, MapPinIcon, TicketIcon } from "lucide-react";
import Link from "next/link";

import { ROUTES } from "@/constants/routes";
import { formatActivityDates, formatKzShort } from "@/lib/format";
import { ACTIVITY_CATEGORY_LABEL } from "../constants";
import { plainText } from "../utils/rich-text";
import type { Activity } from "../schemas/activity.schema";
import { ActivityStatusBadge } from "./ActivityStatusBadge";
import { ActivityVisual } from "./ActivityVisual";

interface ActivitySlideProps {
  activity: Activity;
  priority?: boolean;
}

const MAX_TICKET_CHIPS = 3;

export function ActivitySlide({ activity, priority = false }: ActivitySlideProps) {
  const soldRatio =
    activity.capacity && activity.capacity > 0
      ? Math.min(1, activity.ticketsSold / activity.capacity)
      : null;

  return (
    <article className="grid h-full overflow-hidden rounded-3xl border bg-card shadow-sm md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <ActivityVisual activity={activity} priority={priority} className="h-56 sm:h-64 md:h-full md:min-h-80" />

      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-brand-wine/10 px-2.5 py-0.5 text-xs font-semibold text-brand-wine">
            {ACTIVITY_CATEGORY_LABEL[activity.category]}
          </span>
          <ActivityStatusBadge activity={activity} />
        </div>

        <div>
          <h3 className="text-xl font-bold tracking-tight text-balance sm:text-2xl">{activity.title}</h3>
          <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{plainText(activity.description)}</p>
        </div>

        <dl className="grid gap-2 text-sm">
          <div className="flex items-center gap-2">
            <dt className="sr-only">Data</dt>
            <CalendarDaysIcon aria-hidden className="size-4 shrink-0 text-brand-blue" />
            <dd className="font-medium">{formatActivityDates(activity.startsAt, activity.endsAt)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="sr-only">Local</dt>
            <MapPinIcon aria-hidden className="size-4 shrink-0 text-brand-red" />
            <dd>
              {activity.location}
              {!activity.location.includes(activity.city) && (
                <span className="text-muted-foreground"> · {activity.city}</span>
              )}
            </dd>
          </div>
        </dl>

        {activity.ticketTypes.length > 0 ? (
          <div className="space-y-3">
            <ul className="flex flex-wrap gap-1.5" aria-label="Tipos de ingresso">
              {activity.ticketTypes.slice(0, MAX_TICKET_CHIPS).map((type) => (
                <li
                  key={type.id}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs"
                >
                  <TicketIcon aria-hidden className="size-3.5 text-brand-wine" />
                  <span className="font-medium">{type.name}</span>
                  <span className="text-muted-foreground">
                    {type.price === 0 ? "Gratuito" : formatKzShort(type.price)}
                  </span>
                </li>
              ))}
            </ul>

            {soldRatio !== null ? (
              <div>
                <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                  <span>
                    <span className="font-semibold text-foreground tabular-nums">{activity.ticketsSold}</span>
                    {" / "}
                    {activity.capacity} lugares
                  </span>
                  <span className="tabular-nums">
                    {activity.ticketsRemaining === 0 ? "Esgotado" : `${activity.ticketsRemaining} disponíveis`}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Lotação vendida"
                  aria-valuemin={0}
                  aria-valuemax={activity.capacity ?? 0}
                  aria-valuenow={activity.ticketsSold}
                  className="h-2 overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="h-full rounded-full bg-linear-to-r from-brand-blue to-brand-wine"
                    style={{ width: `${Math.round(soldRatio * 100)}%` }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground tabular-nums">{activity.ticketsSold}</span> ingressos
                vendidos
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Sem venda de ingressos.</p>
        )}

        <div className="mt-auto pt-1">
          <Link
            href={ROUTES.activities.list}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85"
          >
            Ver actividade
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
