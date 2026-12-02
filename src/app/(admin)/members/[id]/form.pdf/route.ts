import { z } from "zod";

import { apiProxy } from "@/lib/api/client";

/** UC-02 A2 — ficha de associado em PDF (layout da ficha em papel). */
export async function GET(_request: Request, ctx: RouteContext<"/members/[id]/form.pdf">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  return apiProxy(`/members/${id}/form.pdf`);
}
