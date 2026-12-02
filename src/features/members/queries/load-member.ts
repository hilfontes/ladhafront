import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { ApiError } from "@/lib/api/client";
import type { MemberDetail } from "../schemas/member.schema";
import { getMember } from "./members.queries";

/** Carrega o associado para uma página; id inválido ou inexistente → 404. */
export async function loadMemberOrNotFound(id: string): Promise<MemberDetail> {
  if (!z.uuid().safeParse(id).success) notFound();
  try {
    return await getMember(id);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
}
