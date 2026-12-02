import { ArrowRightIcon, UserPlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/PageHeader";
import { ROUTES } from "@/constants/routes";
import { FeaturedActivities, FeaturedActivitiesSkeleton } from "@/features/activities/components/FeaturedActivities";
import { DashboardKpiCards, DashboardKpiCardsSkeleton } from "@/features/dashboard/components/DashboardKpiCards";
import { PaymentFilters, PaymentFiltersSkeleton } from "@/features/payments/components/PaymentFilters";
import { RecentPayments, RecentPaymentsSkeleton } from "@/features/payments/components/RecentPayments";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Visão geral dos associados, quotas, pagamentos e actividades da LADHA.",
};

/**
 * Dashboard do Administrador (UC-17, ECR-27).
 * O cabeçalho é estático; cada secção com dados da API carrega dentro do seu
 * próprio <Suspense>, para a página aparecer de imediato.
 */
export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Visão geral da LADHA: associados, quotas, pagamentos e actividades."
        actions={
          <Link
            href={ROUTES.members.new}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/85"
          >
            <UserPlusIcon className="size-4" />
            Novo associado
          </Link>
        }
      />

      <section aria-labelledby="kpis-heading">
        <h2 id="kpis-heading" className="sr-only">
          Indicadores
        </h2>
        <Suspense fallback={<DashboardKpiCardsSkeleton />}>
          <DashboardKpiCards />
        </Suspense>
      </section>

      <section aria-labelledby="activities-heading" className="space-y-4">
        <SectionTitle id="activities-heading" title="Actividades em destaque" href={ROUTES.activities.list} linkLabel="Ver todas" />
        <Suspense fallback={<FeaturedActivitiesSkeleton />}>
          <FeaturedActivities />
        </Suspense>
      </section>

      <section id="pagamentos" aria-labelledby="payments-heading" className="scroll-mt-24 space-y-4">
        <SectionTitle
          id="payments-heading"
          title="Pagamentos recentes"
          href={ROUTES.payments.list}
          linkLabel="Ver todos"
        />
        <Suspense fallback={<PaymentFiltersSkeleton />}>
          <PaymentFilters />
        </Suspense>
        <Suspense fallback={<RecentPaymentsSkeleton />}>
          <RecentPayments searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  );
}

function SectionTitle({ id, title, href, linkLabel }: { id: string; title: string; href: string; linkLabel: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 id={id} className="text-lg font-bold tracking-tight sm:text-xl">
        {title}
      </h2>
      <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
        {linkLabel}
        <ArrowRightIcon className="size-4" />
      </Link>
    </div>
  );
}
