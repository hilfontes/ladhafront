import { ArrowLeftIcon, CircleAlertIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";

import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { ReservationPayForm } from "@/features/activities/components/portal/ReservationPayForm";
import { getReservationInfo } from "@/features/activities/queries/activities.queries";
import type { ReservationInfo } from "@/features/activities/schemas/activity.schema";
import { PAYMENT_STATUS_LABEL } from "@/features/payments/constants";
import { ApiError } from "@/lib/api/client";
import { luandaToday } from "@/lib/format";
import { getPortalMemberId } from "@/lib/portal-session";

export const metadata: Metadata = { title: "Pagar reserva" };

/** UC-15 — Pagamento da reserva: instruções e comprovativo (ECR-23). */
export default function PayReservationPage({ params }: PageProps<"/portal/tickets/[paymentId]/pay">) {
  return (
    <div className="space-y-4">
      <Link
        href={ROUTES.portal.tickets}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> Os meus ingressos
      </Link>
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <ReservationLoader params={params} />
      </Suspense>
    </div>
  );
}

async function ReservationLoader({ params }: Pick<PageProps<"/portal/tickets/[paymentId]/pay">, "params">) {
  await connection();
  if (!(await getPortalMemberId())) redirect(ROUTES.portal.signIn);
  const { paymentId } = await params;
  if (!z.uuid().safeParse(paymentId).success) notFound();
  let info: ReservationInfo;
  try {
    info = await getReservationInfo(paymentId);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pagar reserva</h1>
        {info.activity && (
          <Link href={ROUTES.portal.activity(info.activity.id)} className="text-sm font-semibold text-primary hover:underline">
            {info.activity.title}
          </Link>
        )}
      </div>
      {info.payment.awaitingProof ? (
        <ReservationPayForm info={info} today={luandaToday()} minDate={luandaToday(-info.maxAgeDays)} />
      ) : (
        <div className="space-y-3 rounded-2xl border bg-card p-5 text-sm shadow-xs">
          <p className="flex gap-2">
            <CircleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" />
            {info.payment.status === "PENDING" && info.payment.total === 0
              ? "Pedido de ingressos gratuitos: não há pagamento, aguarda a confirmação da LADHA."
              : info.payment.status === "PENDING"
              ? "O comprovativo desta compra já foi submetido: aguarda a confirmação da LADHA."
              : `Esta compra já não está à espera de pagamento (${PAYMENT_STATUS_LABEL[info.payment.status].toLowerCase()}).`}
          </p>
          <Link href={ROUTES.portal.tickets} className="font-semibold text-primary hover:underline">
            Ver os meus ingressos
          </Link>
        </div>
      )}
    </div>
  );
}
