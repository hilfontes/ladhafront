import { InboxIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { PageHeader } from "@/components/layout/PageHeader";
import { Pagination } from "@/components/layout/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { PAYMENT_METHOD_LABEL, RECEIPT_STATUS_LABEL } from "@/features/payments/constants";
import { ReceiptActions } from "@/features/payments/components/ReceiptActions";
import { ReceiptFilters } from "@/features/payments/components/ReceiptFilters";
import { ListSkeleton, PaymentsSubNav } from "@/features/payments/components/PaymentsSection";
import { getReceipts } from "@/features/payments/queries/get-payments";
import {
  parseReceiptFilters,
  type PaginatedReceipts,
  type ReceiptFilters as Filters,
} from "@/features/payments/schemas/payment.schema";
import { formatKz, formatLongDate, formatMemberNumber, formatTime } from "@/lib/format";
import { logger } from "@/lib/logger";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Recibos",
  description: "Recibos emitidos na confirmação dos pagamentos (UC-12).",
};

/** UC-12 — Lista de recibos (ECR-15). */
export default function ReceiptsPage({ searchParams }: PageProps<"/payments/receipts">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Recibos"
        description="Numeração sequencial por ano (RC AAAA/NNNNNN). Um recibo anulado mantém o número e fica marcado."
      />
      <PaymentsSubNav active="receipts" />
      <Suspense fallback={<Skeleton className="h-10 w-full rounded-full" />}>
        <ReceiptFilters />
      </Suspense>
      <Suspense fallback={<ListSkeleton />}>
        <ReceiptsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ReceiptsList({ searchParams }: { searchParams: PageProps<"/payments/receipts">["searchParams"] }) {
  await connection();
  const filters = parseReceiptFilters(await searchParams);
  let result: PaginatedReceipts;
  try {
    result = await getReceipts(filters);
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load receipts");
    return <SectionError title="Não foi possível carregar os recibos." />;
  }
  if (result.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
        <InboxIcon className="size-7 text-muted-foreground" />
        <p className="font-medium">Nenhum recibo encontrado</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        <span className="font-semibold text-foreground">{result.total}</span> recibo{result.total === 1 ? "" : "s"}
      </p>
      <div className="overflow-x-auto rounded-2xl border bg-card shadow-xs">
        <table className="w-full min-w-[960px] border-collapse text-sm">
          <thead>
            <tr className="border-b bg-muted/60 text-left text-xs font-semibold text-muted-foreground">
              <th scope="col" className="py-3 pr-3 pl-4">Recibo</th>
              <th scope="col" className="py-3 pr-3">Emitido</th>
              <th scope="col" className="py-3 pr-3">Pagador</th>
              <th scope="col" className="py-3 pr-3">Descrição</th>
              <th scope="col" className="py-3 pr-3">Método</th>
              <th scope="col" className="py-3 pr-3 text-right">Total</th>
              <th scope="col" className="py-3 pr-4">Acções</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((receipt) => (
              <tr key={receipt.id} className="border-b last:border-b-0 hover:bg-muted/40">
                <td className="py-3 pr-3 pl-4">
                  <p className={cn("font-mono font-semibold", receipt.status !== "VALID" && "line-through")}>
                    {receipt.number}
                  </p>
                  <span
                    className={cn(
                      "text-xs font-semibold",
                      receipt.status === "VALID" ? "text-success" : "text-brand-red",
                    )}
                  >
                    {RECEIPT_STATUS_LABEL[receipt.status]}
                  </span>
                </td>
                <td className="py-3 pr-3 whitespace-nowrap">
                  {formatLongDate(receipt.issuedAt)}
                  <p className="text-xs text-muted-foreground">{formatTime(receipt.issuedAt)}</p>
                </td>
                <td className="py-3 pr-3">
                  {receipt.payer.memberId ? (
                    <Link href={ROUTES.members.detail(receipt.payer.memberId)} className="font-medium hover:underline">
                      {receipt.payer.name}
                    </Link>
                  ) : (
                    <span className="font-medium">{receipt.payer.name}</span>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {receipt.payer.memberNumber !== null
                      ? `Nº ${formatMemberNumber(receipt.payer.memberNumber)}`
                      : "Comprador externo"}
                  </p>
                </td>
                <td className="max-w-64 py-3 pr-3">
                  <Link href={ROUTES.payments.detail(receipt.paymentId)} className="block truncate hover:underline">
                    {receipt.description}
                  </Link>
                </td>
                <td className="py-3 pr-3 whitespace-nowrap">{PAYMENT_METHOD_LABEL[receipt.method]}</td>
                <td className="py-3 pr-3 text-right font-semibold tabular-nums">{formatKz(receipt.total)}</td>
                <td className="py-3 pr-4">
                  <ReceiptActions pdfUrl={ROUTES.receipts.pdf(receipt.id)} receiptId={receipt.id} compact />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={result.page} totalPages={result.totalPages} hrefFor={(page) => pageHref(filters, page)} />
    </div>
  );
}

function pageHref(filters: Filters, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, page })) {
    if (value !== undefined && !(key === "page" && value === 1)) params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `${ROUTES.payments.receipts}?${query}` : ROUTES.payments.receipts;
}
