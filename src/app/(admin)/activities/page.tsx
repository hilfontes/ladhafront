import { CalendarPlusIcon, InboxIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { PageHeader } from "@/components/layout/PageHeader";
import { Pagination } from "@/components/layout/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { ActivityStatusBadge } from "@/features/activities/components/ActivityStatusBadge";
import { SoldProgress } from "@/features/activities/components/admin/admin-ui";
import { ActivityFilters } from "@/features/activities/components/admin/ActivityFilters";
import { ACTIVITY_CATEGORY_LABEL } from "@/features/activities/constants";
import { getActivities } from "@/features/activities/queries/activities.queries";
import {
  parseActivityFilters,
  type ActivityFilters as Filters,
  type PaginatedActivities,
} from "@/features/activities/schemas/activity.schema";
import { formatActivityDates, formatKz } from "@/lib/format";
import { logger } from "@/lib/logger";

export const metadata: Metadata = {
  title: "Actividades",
  description: "Actividades da LADHA, tipos de ingresso e vendas (UC-13 a UC-16).",
};

/** UC-13 — Lista de actividades (ECR-17). */
export default function ActivitiesPage({ searchParams }: PageProps<"/activities">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Actividades"
        description="Angariações de fundos, palestras, convívios e campanhas. Os ingressos não são validados à entrada."
        actions={
          <Link
            href={ROUTES.activities.new}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/85"
          >
            <CalendarPlusIcon className="size-4" /> Nova actividade
          </Link>
        }
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <ActivitiesList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ActivitiesList({ searchParams }: { searchParams: PageProps<"/activities">["searchParams"] }) {
  await connection();
  const filters = parseActivityFilters(await searchParams);
  let result: PaginatedActivities;
  try {
    result = await getActivities(filters);
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load activities");
    return (
      <div className="space-y-4">
        <ActivityFilters filters={filters} />
        <SectionError title="Não foi possível carregar as actividades." />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ActivityFilters filters={filters} />
      {result.items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
          <InboxIcon className="size-7 text-muted-foreground" />
          <p className="font-medium">Nenhuma actividade encontrada</p>
          <p className="text-sm text-muted-foreground">Ajuste os filtros ou crie uma nova actividade.</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            <span className="font-semibold text-foreground">{result.total}</span> actividade
            {result.total === 1 ? "" : "s"}
          </p>
          <div className="overflow-x-auto rounded-2xl border bg-card shadow-xs">
            <table className="w-full min-w-[860px] border-collapse text-sm">
              <thead>
                <tr className="border-b bg-muted/60 text-left text-xs font-semibold text-muted-foreground">
                  <th scope="col" className="py-3 pr-3 pl-4">Actividade</th>
                  <th scope="col" className="py-3 pr-3">Data</th>
                  <th scope="col" className="py-3 pr-3">Local</th>
                  <th scope="col" className="py-3 pr-3">Estado</th>
                  <th scope="col" className="py-3 pr-3">Vendidos / lotação</th>
                  <th scope="col" className="py-3 pr-4 text-right">Receita confirmada</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((activity) => (
                  <tr key={activity.id} className="border-b last:border-b-0 hover:bg-muted/40">
                    <td className="max-w-72 py-3 pr-3 pl-4">
                      <Link href={ROUTES.activities.detail(activity.id)} className="font-semibold hover:underline">
                        {activity.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">{ACTIVITY_CATEGORY_LABEL[activity.category]}</p>
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">{formatActivityDates(activity.startsAt, activity.endsAt)}</td>
                    <td className="max-w-56 py-3 pr-3">
                      <p className="truncate">{activity.location || "—"}</p>
                      <p className="truncate text-xs text-muted-foreground">{activity.city}</p>
                    </td>
                    <td className="py-3 pr-3">
                      <ActivityStatusBadge activity={activity} />
                    </td>
                    <td className="py-3 pr-3">
                      <SoldProgress sold={activity.ticketsSold} capacity={activity.capacity} />
                    </td>
                    <td className="py-3 pr-4 text-right font-semibold tabular-nums">{formatKz(activity.confirmedRevenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={result.page} totalPages={result.totalPages} hrefFor={(page) => pageHref(filters, page)} />
        </>
      )}
    </div>
  );
}

function pageHref(filters: Filters, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, page })) {
    if (value !== undefined && !(key === "page" && value === 1)) params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `${ROUTES.activities.list}?${query}` : ROUTES.activities.list;
}
