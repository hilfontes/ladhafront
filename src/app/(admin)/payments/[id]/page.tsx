import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";

import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { PaymentDetailView } from "@/features/payments/components/PaymentDetailView";
import { getPayment } from "@/features/payments/queries/get-payments";
import type { PaymentDetail } from "@/features/payments/schemas/payment.schema";
import { ApiError } from "@/lib/api/client";
import { luandaToday } from "@/lib/format";

export const metadata: Metadata = {
  title: "Pagamento",
  description: "Detalhe do pagamento, comprovativo, confirmação e recibo (UC-10 a UC-12).",
};

/** UC-10 — Detalhe do pagamento (ECR-12a). */
export default function PaymentPage({ params }: PageProps<"/payments/[id]">) {
  return (
    <div className="space-y-4">
      <Link
        href={ROUTES.payments.list}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> Pagamentos
      </Link>
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <PaymentLoader params={params} />
      </Suspense>
    </div>
  );
}

async function PaymentLoader({ params }: Pick<PageProps<"/payments/[id]">, "params">) {
  await connection();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  let payment: PaymentDetail;
  try {
    payment = await getPayment(id);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
  return <PaymentDetailView payment={payment} today={luandaToday()} />;
}
