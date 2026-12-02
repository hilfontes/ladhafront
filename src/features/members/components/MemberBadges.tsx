import { cn } from "@/lib/utils";
import { MEMBER_STATUS_LABEL } from "../constants";
import type { MemberDues, MemberStatus } from "../schemas/member.schema";

const STATUS_TONE: Record<MemberStatus, string> = {
  ACTIVE: "bg-success/10 text-success ring-success/20",
  SUSPENDED: "bg-warning/10 text-warning ring-warning/25",
  INACTIVE: "bg-muted text-muted-foreground ring-border",
};

const PILL =
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset";

export function MemberStatusBadge({ status, className }: { status: MemberStatus; className?: string }) {
  return (
    <span className={cn(PILL, STATUS_TONE[status], className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {MEMBER_STATUS_LABEL[status]}
    </span>
  );
}

/** "Em dia" (verde) ou "Em atraso · N meses" (vermelho) — UC-02. */
export function DuesBadge({ dues, className }: { dues: MemberDues; className?: string }) {
  if (dues.overdueMonths > 0) {
    return (
      <span className={cn(PILL, "bg-brand-red/10 text-brand-red ring-brand-red/20", className)}>
        Em atraso · {dues.overdueMonths} {dues.overdueMonths === 1 ? "mês" : "meses"}
      </span>
    );
  }
  if (dues.joiningFeeOverdue) {
    return <span className={cn(PILL, "bg-warning/10 text-warning ring-warning/25", className)}>Jóia por pagar</span>;
  }
  return <span className={cn(PILL, "bg-success/10 text-success ring-success/20", className)}>Em dia</span>;
}
