import { PencilIcon, PrinterIcon, WalletIcon } from "lucide-react";
import Link from "next/link";

import { ROUTES } from "@/constants/routes";
import { formatLongDate, formatMemberNumber } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import type { MemberDetail } from "../schemas/member.schema";
import { ChangeStatusDialog } from "./ChangeStatusDialog";
import { DeleteMemberDialog } from "./DeleteMemberDialog";
import { DuesBadge, MemberStatusBadge } from "./MemberBadges";
import { MemberAvatar } from "./MemberAvatar";

/** Cabeçalho do detalhe (ECR-03): identificação, estado e acções. */
export function MemberDetailHeader({ member }: { member: MemberDetail }) {
  const actionLink =
    "inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors hover:bg-muted";
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-card p-5 shadow-xs">
      <div className="flex min-w-0 items-center gap-4">
        <MemberAvatar memberId={member.id} name={member.fullName} hasPhoto={member.hasPhoto} size={72} />
        <div className="min-w-0">
          <p className="font-mono text-xs text-muted-foreground">Nº {formatMemberNumber(member.memberNumber)}</p>
          <h1 className="truncate text-2xl font-bold tracking-tight">{member.fullName}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <MemberStatusBadge status={member.status} />
            <DuesBadge dues={member.dues} />
            <span>{formatPhone(member.phone)}</span>
            <span aria-hidden>·</span>
            <span>Admitido em {formatLongDate(`${member.admissionDate}T12:00:00Z`)}</span>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={ROUTES.members.edit(member.id)} className={actionLink}>
          <PencilIcon className="size-4" /> Editar
        </Link>
        {member.status !== "INACTIVE" && (
          <Link href={ROUTES.payments.newFor(member.id)} className={actionLink}>
            <WalletIcon className="size-4" /> Registar pagamento
          </Link>
        )}
        <a href={ROUTES.members.formPdf(member.id)} target="_blank" rel="noreferrer" className={actionLink}>
          <PrinterIcon className="size-4" /> Imprimir ficha
        </a>
        {/* key: reinicia o modal quando o estado muda (após router.refresh). */}
        <ChangeStatusDialog key={member.status} member={member} />
        {member.permissions.canDelete && <DeleteMemberDialog memberId={member.id} memberName={member.fullName} />}
      </div>
    </div>
  );
}
