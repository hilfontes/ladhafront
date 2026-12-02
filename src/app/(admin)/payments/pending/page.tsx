import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/PageHeader";
import { PaymentFilters, PaymentFiltersSkeleton } from "@/features/payments/components/PaymentFilters";
import { ListSkeleton, PaymentsList, PaymentsSubNav } from "@/features/payments/components/PaymentsSection";

export const metadata: Metadata = {
  title: "Pagamentos por confirmar",
  description: "Fila de confirmação dos pagamentos (UC-10).",
};

/** UC-10 — Pagamentos por confirmar (ECR-12): mais antigos primeiro, confirmação em lote. */
export default function PendingPaymentsPage({ searchParams }: PageProps<"/payments/pending">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Por confirmar"
        description="Confronte cada pagamento com o extracto ou o dinheiro recebido. Abra o pagamento para ver o comprovativo."
      />
      <PaymentsSubNav active="pending" />
      <Suspense fallback={<PaymentFiltersSkeleton />}>
        <PaymentFilters showStatusTabs={false} extended />
      </Suspense>
      <Suspense fallback={<ListSkeleton />}>
        <PaymentsList searchParams={searchParams} basePath="/payments/pending" queue />
      </Suspense>
    </div>
  );
}
