import { ArrowLeftIcon, CalendarDaysIcon, ClockIcon, MapPinIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";

import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { ACTIVITY_CATEGORY_LABEL } from "@/features/activities/constants";
import { ActivityStatusBadge } from "@/features/activities/components/ActivityStatusBadge";
import { ActivityVisual } from "@/features/activities/components/ActivityVisual";
import { BuyTicketsForm } from "@/features/activities/components/portal/BuyTicketsForm";
import { getPortalActivity } from "@/features/activities/queries/activities.queries";
import type { PortalActivityDetail } from "@/features/activities/schemas/activity.schema";
import { RichText } from "@/features/activities/utils/rich-text";
import { ApiError } from "@/lib/api/client";
import { formatActivityDates, formatDateTime } from "@/lib/format";
import { getPortalMemberId } from "@/lib/portal-session";

export const metadata: Metadata = { title: "Actividade" };

/** UC-15 — Detalhe da actividade e selecção de ingressos (ECR-22). */
export default function PortalActivityPage({ params }: PageProps<"/portal/activities/[id]">) {
  return (
    <div className="space-y-4">
      <Link
        href={ROUTES.portal.activities}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> Actividades
      </Link>
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-2xl" />}>
        <ActivityLoader params={params} />
      </Suspense>
    </div>
  );
}

async function ActivityLoader({ params }: Pick<PageProps<"/portal/activities/[id]">, "params">) {
  await connection();
  if (!(await getPortalMemberId())) redirect(ROUTES.portal.signIn);
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  let detail: PortalActivityDetail;
  try {
    detail = await getPortalActivity(id);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
  const { activity } = detail;

  return (
    <div className="space-y-5">
      <article className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        <ActivityVisual activity={activity} priority className="aspect-[16/10] w-full sm:aspect-[21/9]" />
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <ActivityStatusBadge activity={activity} />
            <span className="text-xs font-medium text-muted-foreground uppercase">
              {ACTIVITY_CATEGORY_LABEL[activity.category]}
            </span>
          </div>
          <h1 className="text-2xl leading-tight font-bold tracking-tight">{activity.title}</h1>
          <p className="flex items-center gap-1.5 text-sm">
            <CalendarDaysIcon className="size-4 shrink-0 text-primary" />
            {formatActivityDates(activity.startsAt, activity.endsAt)}
          </p>
          <p className="flex items-start gap-1.5 text-sm">
            <MapPinIcon className="mt-0.5 size-4 shrink-0 text-primary" />
            {[activity.location, activity.city].filter(Boolean).join(", ")}
          </p>
          {activity.description && <RichText text={activity.description} className="text-sm leading-relaxed" />}
        </div>
      </article>

      {detail.myPending.length > 0 && (
        <section className="space-y-2 rounded-2xl border border-primary/30 bg-primary/5 p-4 text-sm">
          <h2 className="font-semibold">Já tem compras em curso nesta actividade</h2>
          <ul className="space-y-2">
            {detail.myPending.map((pending) => (
              <li key={pending.paymentId} className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <ClockIcon className="size-4 text-warning" />
                  {pending.count} ingresso{pending.count === 1 ? "" : "s"} —{" "}
                  {pending.awaitingProof
                    ? `reserva por pagar${pending.expiresAt ? ` até ${formatDateTime(pending.expiresAt)}` : ""}`
                    : "a aguardar confirmação"}
                </span>
                <Link
                  href={
                    pending.awaitingProof ? ROUTES.portal.payReservation(pending.paymentId) : ROUTES.portal.tickets
                  }
                  className="font-semibold text-primary hover:underline"
                >
                  {pending.awaitingProof ? "Submeter comprovativo" : "Ver"}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {detail.ticketTypes.length > 0 && (
        <BuyTicketsForm
          activityId={activity.id}
          ticketTypes={detail.ticketTypes}
          maxPerPurchase={activity.maxPerPurchase}
          canBuy={detail.canBuy}
          cannotBuyReason={detail.cannotBuyReason}
          reservationHours={detail.reservationHours}
        />
      )}
    </div>
  );
}
