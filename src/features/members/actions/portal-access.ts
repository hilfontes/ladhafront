"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ROUTES } from "@/constants/routes";
import { type ActionResult, INVALID_INPUT, toActionError } from "@/lib/actions/action-result";
import { apiSend } from "@/lib/api/client";
import { type Invitation, invitationSchema, type PortalAccess, portalAccessSchema } from "../schemas/portal-access.schema";

const memberIdSchema = z.uuid();

/** UC-04 — criar acesso / reenviar convite. Devolve a ligação (mostrada uma só vez). */
export async function inviteMemberToPortal(memberId: string): Promise<ActionResult<Invitation>> {
  if (!memberIdSchema.safeParse(memberId).success) return { error: INVALID_INPUT };
  const result = await apiSend("POST", `/members/${memberId}/portal-access/invite`, undefined, invitationSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidatePath(ROUTES.members.detail(memberId));
  return { data: result.data };
}

/** UC-04 A3 — revogar o acesso e terminar as sessões. */
export async function revokeMemberPortalAccess(memberId: string, reason: string): Promise<ActionResult<PortalAccess>> {
  if (!memberIdSchema.safeParse(memberId).success) return { error: INVALID_INPUT };
  const result = await apiSend(
    "POST",
    `/members/${memberId}/portal-access/revoke`,
    { json: { reason: reason.trim() } },
    portalAccessSchema,
  );
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidatePath(ROUTES.members.detail(memberId));
  return { data: result.data };
}
