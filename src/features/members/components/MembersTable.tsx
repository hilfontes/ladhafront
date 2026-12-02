import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import { ROUTES } from "@/constants/routes";
import { formatLongDate, formatMemberNumber } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import type { MemberListItem } from "../schemas/member.schema";
import { DuesBadge, MemberStatusBadge } from "./MemberBadges";
import { MemberAvatar } from "./MemberAvatar";

/** Lista de associados (UC-02, ECR-02). */
export function MembersTable({ members }: { members: MemberListItem[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card shadow-xs">
      <table className="w-full min-w-[880px] text-sm">
        <thead>
          <tr className="border-b bg-muted/60 text-left text-xs font-semibold text-muted-foreground">
            <th scope="col" className="py-3 pl-4">Associado</th>
            <th scope="col" className="py-3">Telefone</th>
            <th scope="col" className="py-3">Município</th>
            <th scope="col" className="py-3">Estado</th>
            <th scope="col" className="py-3">Quotas</th>
            <th scope="col" className="py-3">Último pagamento</th>
            <th scope="col" className="py-3 pr-4">
              <span className="sr-only">Abrir</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {members.map((member) => (
            <tr key={member.id} className="group border-b last:border-0 hover:bg-muted/40">
              <td className="py-3 pl-4">
                <Link href={ROUTES.members.detail(member.id)} className="flex items-center gap-3">
                  <MemberAvatar memberId={member.id} name={member.fullName} hasPhoto={member.hasPhoto} size={36} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold group-hover:text-primary">{member.fullName}</span>
                    <span className="block text-xs text-muted-foreground">
                      Nº {formatMemberNumber(member.memberNumber)}
                      {member.email && <> · {member.email}</>}
                    </span>
                  </span>
                </Link>
              </td>
              <td className="py-3 whitespace-nowrap">{formatPhone(member.phone)}</td>
              <td className="py-3">
                {member.municipalityName}
                <span className="block text-xs text-muted-foreground">{member.provinceName}</span>
              </td>
              <td className="py-3">
                <MemberStatusBadge status={member.status} />
              </td>
              <td className="py-3">
                <DuesBadge dues={member.dues} />
              </td>
              <td className="py-3 whitespace-nowrap text-muted-foreground">
                {member.lastConfirmedPaymentAt ? formatLongDate(member.lastConfirmedPaymentAt) : "—"}
              </td>
              <td className="py-3 pr-4 text-right">
                <Link
                  href={ROUTES.members.detail(member.id)}
                  aria-label={`Abrir a ficha de ${member.fullName}`}
                  className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <ChevronRightIcon className="size-4" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
