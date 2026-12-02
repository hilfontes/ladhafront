import { ArrowLeftIcon, CalendarDaysIcon, InboxIcon, MapPinIcon, TicketIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { PageHeader } from "@/components/layout/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { ActivityStatusBadge } from "@/features/activities/components/ActivityStatusBadge";
import { ActivityVisual } from "@/features/activities/components/ActivityVisual";
import { getActivities } from "@/features/activities/queries/activities.queries";
import type { PaginatedActivities } from "@/features/activities/schemas/activity.schema";
import { formatActivityDates, formatKz } from "@/lib/format";
import { logger } from "@/lib/logger";

export const metadata: Metadata = {
  title: "Vender ingressos",
  description: "Escolher a actividade para vender ingressos (UC-14).",
};

/** UC-14 passo 1 — "Pagamentos → Vender ingressos": actividades com as vendas abertas. */
export default function SellTicketsPickerPage() {
  return (
    <div className="space-y-6">
      <Link
        href={ROUTES.payments.list}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> Pagamentos
      </Link>
      <PageHeader
        title="Vender ingressos"
        description="Escolha a actividade. Só aparecem as publicadas com as vendas abertas; a venda à porta faz-se no detalhe da actividade."
      />
      <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
        <OpenActivities />
      </Suspense>
    </div>
  );
}

async function OpenActivities() {
  await connection();
  let result: PaginatedActivities;
  try {
    result = await getActivities({ status: "PUBLISHED" });
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load activities for sale");
    return <SectionError title="Não foi possível carregar as actividades." />;
  }
  const open = result.items.filter((activity) => activity.salesOpen);
  if (open.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
        <InboxIcon className="size-7 text-muted-foreground" />
        <p className="font-medium">Não há actividades com as vendas abertas</p>
        <Link href={ROUTES.activities.list} className="text-sm font-semibold text-primary hover:underline">
          Ver todas as actividades
        </Link>
      </div>
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {open.map((activity) => (
        <li key={activity.id}>
          <Link
            href={ROUTES.activities.sell(activity.id)}
            className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-xs transition-shadow hover:shadow-md"
          >
            <ActivityVisual activity={activity} className="aspect-[16/9]" />
            <div className="flex flex-1 flex-col gap-2 p-4">
              <ActivityStatusBadge activity={activity} className="w-fit" />
              <p className="font-semibold group-hover:underline">{activity.title}</p>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <CalendarDaysIcon className="size-4" /> {formatActivityDates(activity.startsAt, activity.endsAt)}
              </p>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPinIcon className="size-4" /> {activity.location}
              </p>
              <p className="mt-auto flex items-center justify-between pt-2 text-sm">
                <span>
                  {activity.lowestPrice === null
                    ? "—"
                    : activity.lowestPrice === 0
                      ? "Gratuito"
                      : `a partir de ${formatKz(activity.lowestPrice)}`}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-primary">
                  <TicketIcon className="size-4" /> Vender
                </span>
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
