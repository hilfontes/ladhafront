import { z } from "zod";

import { apiProxy } from "@/lib/api/client";

/** UC-16 — comprovativo do reembolso (storage privado da API). */
export async function GET(_request: Request, ctx: RouteContext<"/payments/[id]/refund-proof">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  return apiProxy(`/payments/${id}/refund/proof`);
}
