"use server";

import { z } from "zod";

import { apiSend } from "@/lib/api/client";
import { memberPayloadSchema, type MemberPayload } from "../schemas/member-form.schema";
import { memberDetailSchema } from "../schemas/member.schema";
import { type ActionResult, INVALID_INPUT, toActionError } from "./action-result";

const inputSchema = memberPayloadSchema.extend({
  acknowledgePossibleDuplicates: z.boolean().optional(),
});

/** UC-01 — regista o associado. A1/A2/A3 chegam como erros tipados. */
export async function createMember(
  payload: MemberPayload & { acknowledgePossibleDuplicates?: boolean },
): Promise<ActionResult<{ id: string; memberNumber: number }>> {
  const parsed = inputSchema.safeParse(payload);
  if (!parsed.success) return { error: INVALID_INPUT };

  const result = await apiSend("POST", "/members", { json: parsed.data }, memberDetailSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  return { data: { id: result.data.id, memberNumber: result.data.memberNumber } };
}
