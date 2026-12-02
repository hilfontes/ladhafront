import { InboxIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { MyTicketsList } from "@/features/activities/components/portal/MyTicketsList";
import { getMyTickets } from "@/features/activities/queries/activities.queries";
import type { MyTicketsGroup } from "@/features/activities/schemas/activity.schema";
import { logger } from "@/lib/logger";
import { getPortalMemberId } from "@/lib/portal-session";

export const metadata: Metadata = { title: "Os meus ingressos" };

/** UC-15 — Os meus ingressos (ECR-24). */
export default function MyTicketsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Os meus ingressos</h1>
      <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
        <MyTickets />
      </Suspense>
    </div>
  );
}

async function MyTickets() {
  await connection();
  if (!(await getPortalMemberId())) redirect(ROUTES.portal.signIn);
  let groups: MyTicketsGroup[];
  try {
    groups = await getMyTickets();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load my tickets");
    return <SectionError title="Não foi possível carregar os seus ingressos." />;
  }
  if (groups.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
        <InboxIcon className="size-7 text-muted-foreground" />
        <p className="font-medium">Ainda não comprou ingressos</p>
        <Link href={ROUTES.portal.activities} className="text-sm font-semibold text-primary hover:underline">
          Ver as actividades
        </Link>
      </div>
    );
  }
  return <MyTicketsList groups={groups} />;
}
