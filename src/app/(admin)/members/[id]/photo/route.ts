import { z } from "zod";

import { apiProxy } from "@/lib/api/client";

/** Fotografia do associado (dados pessoais: servida pela API, sem cache partilhada). */
export async function GET(_request: Request, ctx: RouteContext<"/members/[id]/photo">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  return apiProxy(`/members/${id}/photo`);
}
