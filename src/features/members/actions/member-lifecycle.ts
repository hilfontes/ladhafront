"use server";

import { z } from "zod";

import { apiSend } from "@/lib/api/client";
import {
  duplicateMatchSchema,
  inactivationCauseSchema,
  memberDetailSchema,
  memberStatusSchema,
  type DuplicateMatch,
} from "../schemas/member.schema";
import { type ActionResult, INVALID_INPUT, toActionError } from "./action-result";

const changeStatusSchema = z.object({
  id: z.uuid(),
  status: memberStatusSchema,
  effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().trim().min(1).max(500),
  inactivationCause: inactivationCauseSchema.optional(),
});

/** UC-03 — alterar estado (suspender, inactivar, reactivar). */
export async function changeMemberStatus(
  input: z.input<typeof changeStatusSchema>,
): Promise<ActionResult<{ id: string }>> {
  const parsed = changeStatusSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  const { id, ...body } = parsed.data;

  const result = await apiSend("POST", `/members/${id}/status`, { json: body }, memberDetailSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  return { data: { id } };
}

const deleteSchema = z.object({ id: z.uuid(), reason: z.string().trim().min(1).max(500) });

/** UC-03 A4 — eliminar associado criado por erro. */
export async function deleteMember(input: z.input<typeof deleteSchema>): Promise<ActionResult<{ id: string }>> {
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };

  const result = await apiSend(
    "DELETE",
    `/members/${parsed.data.id}`,
    { json: { reason: parsed.data.reason } },
    z.undefined(),
  );
  if (!result.ok) return { error: toActionError(result.problem) };
  return { data: { id: parsed.data.id } };
}

const duplicatesSchema = z.object({
  fullName: z.string().trim().min(3).max(150),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  excludeId: z.uuid().optional(),
});

/** UC-01 passo 5 — aviso antecipado de possíveis duplicados. */
export async function checkMemberDuplicates(
  input: z.input<typeof duplicatesSchema>,
): Promise<DuplicateMatch[]> {
  const parsed = duplicatesSchema.safeParse(input);
  if (!parsed.success) return [];
  const result = await apiSend("POST", "/members/duplicates", { json: parsed.data }, z.array(duplicateMatchSchema));
  return result.ok ? result.data : [];
}
