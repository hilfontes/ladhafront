import { z } from "zod";

import { apiProxy } from "@/lib/api/client";

/** Comprovativo do pagamento (storage privado, servido pela API). */
export async function GET(_request: Request, ctx: RouteContext<"/payments/[id]/proof">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  return apiProxy(`/payments/${id}/proof`);
}
