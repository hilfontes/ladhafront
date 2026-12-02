import { z } from "zod";

import { apiProxy } from "@/lib/api/client";

/** UC-14 passo 9 — PDF dos ingressos (só depois da confirmação). */
export async function GET(request: Request, ctx: RouteContext<"/payments/[id]/tickets">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  const download = new URL(request.url).searchParams.get("download") === "1";
  return apiProxy(`/payments/${id}/tickets/pdf`, { download: download ? "1" : undefined });
}
