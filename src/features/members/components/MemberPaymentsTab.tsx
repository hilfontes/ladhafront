import { InboxIcon } from "lucide-react";
import { connection } from "next/server";

import { SectionError } from "@/components/feedback/SectionError";
import { PaymentsTable } from "@/features/payments/components/PaymentsTable";
import { getPayments } from "@/features/payments/queries/get-payments";
import type { PaginatedPayments } from "@/features/payments/schemas/payment.schema";
import { logger } from "@/lib/logger";

interface MemberPaymentsTabProps {
  memberId: string;
  /** "Ingressos" mostra só as compras de ingressos. */
  onlyTickets?: boolean;
}

/** Separadores "Pagamentos" e "Ingressos" do detalhe do associado. */
export async function MemberPaymentsTab({ memberId, onlyTickets = false }: MemberPaymentsTabProps) {
  await connection();
  let result: PaginatedPayments;
  try {
    result = await getPayments({ type: onlyTickets ? "TICKET" : undefined }, { page: 1, limit: 50, memberId });
  } catch (err) {
    logger.error({ err: String(err), memberId }, "Failed to load member payments");
    return <SectionError title="Não foi possível carregar os pagamentos." />;
  }

  if (result.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
        <InboxIcon className="size-7 text-muted-foreground" />
        <p className="font-medium">{onlyTickets ? "Sem compras de ingressos" : "Sem pagamentos registados"}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {result.total} {onlyTickets ? "compra(s) de ingressos" : "pagamento(s)"}
        {result.total > result.items.length && ` — a mostrar os ${result.items.length} mais recentes`}
      </p>
      <PaymentsTable payments={result.items} />
    </div>
  );
}
