"use server";

import { z } from "zod";

import { apiSend } from "@/lib/api/client";
import { memberPayloadSchema, type MemberPayload } from "../schemas/member-form.schema";
import { memberDetailSchema } from "../schemas/member.schema";
import { type ActionResult, INVALID_INPUT, toActionError } from "./action-result";

const inputSchema = memberPayloadSchema.omit({ migration: true });

/** UC-03 — edita a ficha (a API audita os valores antes/depois). */
export async function updateMember(id: string, payload: MemberPayload): Promise<ActionResult<{ id: string }>> {
  const validId = z.uuid().safeParse(id);
  const parsed = inputSchema.safeParse(payload);
  if (!validId.success || !parsed.success) return { error: INVALID_INPUT };

  const result = await apiSend("PUT", `/members/${validId.data}`, { json: parsed.data }, memberDetailSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  return { data: { id: result.data.id } };
}
