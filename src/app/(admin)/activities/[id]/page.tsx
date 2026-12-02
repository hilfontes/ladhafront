import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";

import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import {
  ActivityDataTab,
  ActivityFinanceTab,
  ActivityHeader,
  ActivitySalesTab,
  type ActivityTab,
  ActivityTabsNav,
} from "@/features/activities/components/admin/ActivityDetailSections";
import { getActivity } from "@/features/activities/queries/activities.queries";
import type { ActivityDetail } from "@/features/activities/schemas/activity.schema";
import { ApiError } from "@/lib/api/client";

export const metadata: Metadata = {
  title: "Actividade",
  description: "Detalhe da actividade, ingressos vendidos e resumo financeiro (UC-13 a UC-16).",
};

/** UC-13 — Detalhe da actividade (ECR-19). */
export default function ActivityPage({ params, searchParams }: PageProps<"/activities/[id]">) {
  return (
    <div className="space-y-4">
      <Link
        href={ROUTES.activities.list}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> Actividades
      </Link>
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <ActivityLoader params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ActivityLoader({ params, searchParams }: PageProps<"/activities/[id]">) {
  await connection();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const rawTab = (await searchParams).tab;
  const tab: ActivityTab = rawTab === "sales" || rawTab === "finance" ? rawTab : "data";
  let activity: ActivityDetail;
  try {
    activity = await getActivity(id);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
  return (
    <div className="space-y-5">
      <ActivityHeader activity={activity} />
      <ActivityTabsNav activityId={id} active={tab} />
      {tab === "data" && <ActivityDataTab activity={activity} />}
      {tab === "sales" && (
        <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
          <ActivitySalesTab activityId={id} />
        </Suspense>
      )}
      {tab === "finance" && (
        <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
          <ActivityFinanceTab activityId={id} />
        </Suspense>
      )}
    </div>
  );
}
