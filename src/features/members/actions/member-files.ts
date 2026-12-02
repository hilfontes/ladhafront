"use server";

import { z } from "zod";

import { apiSend } from "@/lib/api/client";
import { MAX_PHOTO_BYTES, MAX_SIGNED_FORM_BYTES } from "../constants";
import { memberDetailSchema } from "../schemas/member.schema";
import { type ActionResult, INVALID_INPUT, toActionError } from "./action-result";

const kindSchema = z.enum(["photo", "signed-form"]);
export type MemberFileKind = z.infer<typeof kindSchema>;

const LIMITS: Record<MemberFileKind, number> = {
  photo: MAX_PHOTO_BYTES,
  "signed-form": MAX_SIGNED_FORM_BYTES,
};

/** Fotografia (JPG/PNG ≤ 2 MB) ou ficha assinada (PDF/JPG/PNG ≤ 5 MB). */
export async function uploadMemberFile(
  id: string,
  kind: MemberFileKind,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const validId = z.uuid().safeParse(id);
  const validKind = kindSchema.safeParse(kind);
  const file = formData.get("file");
  if (!validId.success || !validKind.success || !(file instanceof File) || file.size === 0) {
    return { error: INVALID_INPUT };
  }
  if (file.size > LIMITS[validKind.data]) {
    return {
      error: {
        code: "FILE_TOO_LARGE",
        message: `O ficheiro excede ${LIMITS[validKind.data] / 1024 / 1024} MB.`,
        fieldErrors: {},
      },
    };
  }

  const body = new FormData();
  body.set("file", file, file.name);
  const result = await apiSend("PUT", `/members/${validId.data}/${validKind.data}`, { form: body }, memberDetailSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  return { data: { id: validId.data } };
}

export async function removeMemberFile(id: string, kind: MemberFileKind): Promise<ActionResult<{ id: string }>> {
  const validId = z.uuid().safeParse(id);
  const validKind = kindSchema.safeParse(kind);
  if (!validId.success || !validKind.success) return { error: INVALID_INPUT };

  const result = await apiSend("DELETE", `/members/${validId.data}/${validKind.data}`, undefined, memberDetailSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  return { data: { id: validId.data } };
}
