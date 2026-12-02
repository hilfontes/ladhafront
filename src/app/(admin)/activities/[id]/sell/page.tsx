import { ArrowLeftIcon, CalendarDaysIcon, MapPinIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";

import { PageHeader } from "@/components/layout/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { ActivityStatusBadge } from "@/features/activities/components/ActivityStatusBadge";
import { SellTicketsForm } from "@/features/activities/components/admin/SellTicketsForm";
import { getSaleOptions } from "@/features/activities/queries/activities.queries";
import type { SaleOptions } from "@/features/activities/schemas/activity.schema";
import { ApiError } from "@/lib/api/client";
import { formatActivityDates, luandaToday } from "@/lib/format";

export const metadata: Metadata = {
  title: "Vender ingressos",
  description: "Venda de ingressos a associados ou a pessoas externas (UC-14).",
};

/** UC-14 — Vender ingressos (ECR-20). */
export default function SellTicketsPage({ params, searchParams }: PageProps<"/activities/[id]/sell">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <SellLoader params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SellLoader({ params, searchParams }: PageProps<"/activities/[id]/sell">) {
  await connection();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const query = await searchParams;
  const rawMember = typeof query.memberId === "string" ? query.memberId : undefined;
  const memberId = rawMember && z.uuid().safeParse(rawMember).success ? rawMember : undefined;
  const doorSale = query.doorSale === "1";

  let options: SaleOptions;
  try {
    options = await getSaleOptions(id, { memberId, doorSale });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
  const { activity } = options;
  return (
    <>
      <Link
        href={ROUTES.activities.detail(id)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> {activity.title}
      </Link>
      <PageHeader
        title="Vender ingressos"
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <ActivityStatusBadge activity={activity} />
            <span className="inline-flex items-center gap-1.5">
              <CalendarDaysIcon className="size-4" /> {formatActivityDates(activity.startsAt, activity.endsAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPinIcon className="size-4" /> {[activity.location, activity.city].filter(Boolean).join(" — ")}
            </span>
          </span>
        }
      />
      <SellTicketsForm
        key={`${options.buyer?.memberId ?? "external"}-${doorSale}`}
        options={options}
        pickMember={query.buyer === "member" && !memberId}
        today={luandaToday()}
      />
    </>
  );
}
