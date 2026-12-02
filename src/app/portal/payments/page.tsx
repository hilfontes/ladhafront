import { InboxIcon } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";

import { SectionError } from "@/components/feedback/SectionError";
import { Pagination } from "@/components/layout/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { MyDuesSummary, MyPaymentsFilters, MyPaymentsList } from "@/features/payments/components/PortalPayments";
import { getMyBilling, getMyPayments } from "@/features/payments/queries/get-payments";
import { paymentLineTypeSchema, paymentStatusSchema } from "@/features/payments/schemas/payment.schema";
import { logger } from "@/lib/logger";
import { getPortalMemberId } from "@/lib/portal-session";

export const metadata: Metadata = { title: "Os meus pagamentos" };

const filtersSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
  type: paymentLineTypeSchema.optional().catch(undefined),
  status: paymentStatusSchema.optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
});

/** UC-12 — Os meus pagamentos (ECR-14) + resumo das quotas (ECR-09). */
export default function MyPaymentsPage({ searchParams }: PageProps<"/portal/payments">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <MyPayments searchParams={searchParams} />
    </Suspense>
  );
}

async function MyPayments({ searchParams }: Pick<PageProps<"/portal/payments">, "searchParams">) {
  await connection();
  if (!(await getPortalMemberId())) redirect(ROUTES.portal.signIn);
  const params = await searchParams;
  const first = (key: string) => (Array.isArray(params[key]) ? params[key][0] : params[key]) || undefined;
  const filters = filtersSchema.parse({
    year: first("year"),
    type: first("type"),
    status: first("status"),
    page: first("page"),
  });

  let billing, payments;
  try {
    [billing, payments] = await Promise.all([getMyBilling(), getMyPayments(filters)]);
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load portal payments");
    return <SectionError title="Não foi possível carregar os seus pagamentos." />;
  }

  const currentYear = Number(new Date().toISOString().slice(0, 4));
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);
  const query = (page: number) => {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...filters, page })) {
      if (value !== undefined && !(key === "page" && value === 1)) qs.set(key, String(value));
    }
    return qs.toString() ? `${ROUTES.portal.payments}?${qs}` : ROUTES.portal.payments;
  };

  return (
    <div className="space-y-6">
      <MyDuesSummary billing={billing} />
      <section className="space-y-3">
        <h2 className="text-lg font-bold">Os meus pagamentos</h2>
        <MyPaymentsFilters filters={filters} years={years} />
        {payments.items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-6 py-10 text-center">
            <InboxIcon className="size-7 text-muted-foreground" />
            <p className="font-medium">Sem pagamentos</p>
          </div>
        ) : (
          <MyPaymentsList payments={payments.items} />
        )}
        <Pagination page={payments.page} totalPages={payments.totalPages} hrefFor={query} />
      </section>
    </div>
  );
}
