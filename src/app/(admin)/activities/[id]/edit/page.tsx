import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";

import { PageHeader } from "@/components/layout/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { ActivityForm } from "@/features/activities/components/admin/ActivityForm";
import { PosterUploader } from "@/features/activities/components/admin/PosterUploader";
import { getActivity } from "@/features/activities/queries/activities.queries";
import type { ActivityDetail } from "@/features/activities/schemas/activity.schema";
import { ApiError } from "@/lib/api/client";

export const metadata: Metadata = {
  title: "Editar actividade",
  description: "Alterar a actividade, o cartaz e os tipos de ingresso (UC-13).",
};

/** UC-13 — Editar actividade (ECR-18), com as regras de cada estado. */
export default function EditActivityPage({ params }: PageProps<"/activities/[id]/edit">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <EditLoader params={params} />
      </Suspense>
    </div>
  );
}

async function EditLoader({ params }: Pick<PageProps<"/activities/[id]/edit">, "params">) {
  await connection();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  let activity: ActivityDetail;
  try {
    activity = await getActivity(id);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
  const readOnly = activity.editMode === "READ_ONLY";
  return (
    <>
      <Link
        href={ROUTES.activities.detail(id)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> {activity.title}
      </Link>
      <PageHeader title="Editar actividade" description={activity.title} />
      <PosterUploader activityId={id} posterUrl={activity.posterUrl} disabled={readOnly} />
      {readOnly ? (
        <p className="rounded-2xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
          Actividade realizada ou cancelada: só leitura.
        </p>
      ) : (
        <ActivityForm activity={activity} />
      )}
    </>
  );
}
