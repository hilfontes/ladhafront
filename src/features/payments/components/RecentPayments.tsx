import { ArrowRightIcon, InboxIcon } from "lucide-react";
import Link from "next/link";

import { SectionError } from "@/components/feedback/SectionError";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { logger } from "@/lib/logger";
import { DASHBOARD_PAYMENTS_LIMIT } from "../constants";
import { getPayments } from "../queries/get-payments";
import { parsePaymentFilters, type PaginatedPayments } from "../schemas/payment.schema";
import { PaymentsTable } from "./PaymentsTable";

interface RecentPaymentsProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Pagamentos mais recentes, filtrados pelos parâmetros do URL. */
export async function RecentPayments({ searchParams }: RecentPaymentsProps) {
  const filters = parsePaymentFilters(await searchParams);

  let result: PaginatedPayments;
  try {
    result = await getPayments(filters, { page: 1, limit: DASHBOARD_PAYMENTS_LIMIT });
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load payments");
    return <SectionError title="Não foi possível carregar os pagamentos." />;
  }

  if (result.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
        <InboxIcon className="size-7 text-muted-foreground" />
        <p className="font-medium">Nenhum pagamento encontrado</p>
        <p className="text-sm text-muted-foreground">Ajuste a pesquisa ou limpe os filtros.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        A mostrar <span className="font-semibold text-foreground">{result.items.length}</span> de{" "}
        <span className="font-semibold text-foreground">{result.total}</span> pagamento{result.total === 1 ? "" : "s"}
      </p>
      <PaymentsTable payments={result.items} />
      {result.total > result.items.length && (
        <div className="flex justify-center">
          <Link
            href={ROUTES.payments.list}
            className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors hover:bg-muted"
          >
            Ver todos os pagamentos
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
      )}
    </div>
  );
}

export function RecentPaymentsSkeleton() {
  return (
    <div className="space-y-3" aria-busy aria-label="A carregar pagamentos">
      <Skeleton className="h-4 w-48" />
      <div className="space-y-2 rounded-2xl border bg-card p-4">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}
