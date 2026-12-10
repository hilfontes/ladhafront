import { connection } from "next/server";

import { SectionError } from "@/components/feedback/SectionError";
import { apiGet } from "@/lib/api/client";
import { logger } from "@/lib/logger";
import type { MemberDetail } from "../schemas/member.schema";
import { type PortalAccess, portalAccessSchema } from "../schemas/portal-access.schema";
import { MemberAccessPanel } from "./MemberAccessPanel";

/** Separador "Acesso" do associado (UC-04, ECR-05). */
export async function MemberAccessTab({ member }: { member: MemberDetail }) {
  await connection();
  let access: PortalAccess;
  try {
    access = await apiGet(`/members/${member.id}/portal-access`, portalAccessSchema);
  } catch (err) {
    logger.error({ err: String(err), memberId: member.id }, "Failed to load portal access");
    return <SectionError title="Não foi possível carregar o acesso ao portal." />;
  }
  return <MemberAccessPanel memberId={member.id} memberName={member.fullName} memberPhone={member.phone} initial={access} />;
}
