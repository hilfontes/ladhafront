import { InboxIcon, TicketIcon, WalletIcon } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { Pagination } from "@/components/layout/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { logger } from "@/lib/logger";
import { cn } from "@/lib/utils";
import { getPayments, getPendingCount } from "../queries/get-payments";
import { type PaginatedPayments, type PaymentFilters, parsePaymentFilters } from "../schemas/payment.schema";
import { PaymentsTable } from "./PaymentsTable";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const SUB_NAV = [
  { key: "all", label: "Todos os pagamentos", href: ROUTES.payments.list },
  { key: "pending", label: "Por confirmar", href: ROUTES.payments.pending },
  { key: "receipts", label: "Recibos", href: ROUTES.payments.receipts },
  { key: "refunds", label: "Reembolsos", href: ROUTES.tickets.refunds },
] as const;

/** Separadores da área de pagamentos, com a contagem de pendentes (UC-10 passo 1). */
export function PaymentsSubNav({ active }: { active: (typeof SUB_NAV)[number]["key"] }) {
  return (
    <nav aria-label="Pagamentos" className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
      <div className="flex flex-wrap gap-1">
        {SUB_NAV.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            aria-current={item.key === active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors",
              item.key === active ? "bg-primary text-primary-foreground" : "text-foreground/70 hover:bg-muted",
            )}
          >
            {item.label}
            {item.key === "pending" && (
              <Suspense fallback={null}>
                <PendingCountBadge highlighted={item.key === active} />
              </Suspense>
            )}
            {item.key === "refunds" && (
              <Suspense fallback={null}>
                <ToRefundCountBadge highlighted={item.key === active} />
              </Suspense>
            )}
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link
          href={ROUTES.tickets.sell}
          className="inline-flex h-10 items-center gap-2 rounded-full border bg-card px-4 text-sm font-semibold hover:bg-muted"
        >
          <TicketIcon className="size-4" /> Vender ingressos
        </Link>
        <Link
          href={ROUTES.payments.new}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/85"
        >
          <WalletIcon className="size-4" /> Registar pagamento
        </Link>
      </div>
    </nav>
  );
}

export async function PendingCountBadge({ highlighted = false }: { highlighted?: boolean }) {
  await connection();
  let count: number;
  try {
    count = await getPendingCount();
  } catch {
    return null;
  }
  if (count === 0) return null;
  return (
    <span
      aria-label={`${count} por confirmar`}
      className={cn(
        "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] leading-5 font-bold tabular-nums",
        highlighted ? "bg-primary-foreground text-primary" : "bg-warning text-white",
      )}
    >
      {count}
    </span>
  );
}

/** UC-16 — compras a reembolsar (actividades canceladas). */
async function ToRefundCountBadge({ highlighted }: { highlighted: boolean }) {
  await connection();
  let count: number;
  try {
    count = (await getPayments({ status: "TO_REFUND" }, { limit: 1 })).total;
  } catch {
    return null;
  }
  if (count === 0) return null;
  return (
    <span
      aria-label={`${count} a reembolsar`}
      className={cn(
        "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] leading-5 font-bold tabular-nums",
        highlighted ? "bg-primary-foreground text-primary" : "bg-brand-wine text-white",
      )}
    >
      {count}
    </span>
  );
}

interface PaymentsListProps {
  searchParams: SearchParams;
  basePath: string;
  /** Fila "Por confirmar": só pendentes, mais antigos primeiro, confirmação em lote. */
  queue?: boolean;
}

export async function PaymentsList({ searchParams, basePath, queue = false }: PaymentsListProps) {
  // Fora do try/catch: no prerender, connection() rejeita de propósito.
  await connection();
  const parsed = parsePaymentFilters(await searchParams);
  const filters: PaymentFilters = queue ? { ...parsed, status: "PENDING" } : parsed;
  let result: PaginatedPayments;
  try {
    result = await getPayments(filters, {
      order: queue ? "oldest" : "newest",
      awaitingProof: queue ? false : undefined,
    });
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load payments");
    return <SectionError title="Não foi possível carregar os pagamentos." />;
  }

  if (result.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
        <InboxIcon className="size-7 text-muted-foreground" />
        <p className="font-medium">{queue ? "Não há pagamentos por confirmar" : "Nenhum pagamento encontrado"}</p>
        <p className="text-sm text-muted-foreground">
          {queue ? "Tudo em dia. Os novos pagamentos aparecem aqui." : "Ajuste a pesquisa ou limpe os filtros."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        <span className="font-semibold text-foreground">{result.total}</span> pagamento{result.total === 1 ? "" : "s"}
        {queue && " · do mais antigo para o mais recente"}
      </p>
      <PaymentsTable payments={result.items} batchConfirm={queue} />
      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        hrefFor={(page) => pageHref(basePath, queue ? { ...filters, status: undefined } : filters, page)}
      />
    </div>
  );
}

function pageHref(basePath: string, filters: PaymentFilters, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, page })) {
    if (value !== undefined && !(key === "page" && value === 1)) params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function ListSkeleton() {
  return (
    <div className="space-y-2 rounded-2xl border bg-card p-4" aria-busy aria-label="A carregar">
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}
