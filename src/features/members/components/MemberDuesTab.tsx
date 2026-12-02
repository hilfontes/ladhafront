import { CalendarCheckIcon, CircleAlertIcon, WalletIcon } from "lucide-react";
import Link from "next/link";

import { ROUTES } from "@/constants/routes";
import type { MemberDetail } from "../schemas/member.schema";
import { DuesBadge } from "./MemberBadges";

const MONTHS_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function monthLabel(yearMonth: string | null): string {
  if (!yearMonth) return "Nenhuma";
  const [year, month] = yearMonth.split("-").map(Number);
  return `${MONTHS_PT[month - 1]}/${year}`;
}

/**
 * Separador "Quotas" — resumo da situação. A grelha mês a mês e as isenções
 * chegam com a conta-corrente completa (UC-07).
 */
export function MemberDuesTab({ member }: { member: MemberDetail }) {
  const { dues } = member;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard icon={CalendarCheckIcon} label="Situação">
          <DuesBadge dues={dues} />
        </SummaryCard>
        <SummaryCard icon={WalletIcon} label="Quotas pagas até">
          <span className="text-lg font-bold">{monthLabel(dues.paidThrough)}</span>
        </SummaryCard>
        <SummaryCard icon={CircleAlertIcon} label="Jóia">
          <span className="text-lg font-bold">
            {dues.joiningFeePaid
              ? "Paga"
              : dues.joiningFee === "PENDING"
                ? "A aguardar confirmação"
                : dues.joiningFeeOverdue
                  ? "Por pagar (em atraso)"
                  : "Por pagar"}
          </span>
        </SummaryCard>
      </div>
      {dues.pendingMonths > 0 && (
        <p className="text-sm text-muted-foreground">
          {dues.pendingMonths} mês(es) em pagamentos por confirmar — não contam como dívida nem como pagos.
        </p>
      )}
      {member.statusHistory.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Os meses de suspensão ou inactividade não contam como quotas em atraso.
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed bg-card p-4 text-sm">
        <p className="text-muted-foreground">A grelha mês a mês e as isenções chegam com a conta-corrente (UC-07).</p>
        <Link href={ROUTES.payments.newFor(member.id)} className="font-semibold text-primary hover:underline">
          Registar pagamento
        </Link>
      </div>
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof WalletIcon;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-xs">
      <p className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="size-4" /> {label}
      </p>
      {children}
    </div>
  );
}
