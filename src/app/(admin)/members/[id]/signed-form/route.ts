import { z } from "zod";

import { apiProxy } from "@/lib/api/client";

/** Ficha assinada digitalizada (PDF/JPG/PNG). */
export async function GET(_request: Request, ctx: RouteContext<"/members/[id]/signed-form">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  return apiProxy(`/members/${id}/signed-form`);
}
