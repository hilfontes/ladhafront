import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/PageHeader";
import { PaymentFilters, PaymentFiltersSkeleton } from "@/features/payments/components/PaymentFilters";
import { ListSkeleton, PaymentsList, PaymentsSubNav } from "@/features/payments/components/PaymentsSection";

export const metadata: Metadata = {
  title: "Pagamentos",
  description: "Pagamentos de jóia, quotas e ingressos — pesquisa, filtros e estado.",
};

/** UC-08 a UC-11 — lista de pagamentos. */
export default function PaymentsPage({ searchParams }: PageProps<"/payments">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Pagamentos"
        description="Todos os pagamentos de jóia, quotas e ingressos. Os recibos só existem depois da confirmação."
      />
      <PaymentsSubNav active="all" />
      <Suspense fallback={<PaymentFiltersSkeleton />}>
        <PaymentFilters extended />
      </Suspense>
      <Suspense fallback={<ListSkeleton />}>
        <PaymentsList searchParams={searchParams} basePath="/payments" />
      </Suspense>
    </div>
  );
}
