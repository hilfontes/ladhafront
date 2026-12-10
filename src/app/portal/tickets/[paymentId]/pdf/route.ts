import { z } from "zod";

import { apiProxy } from "@/lib/api/client";
import { getPortalMemberId, portalHeaders } from "@/lib/portal-session";

/** UC-15 passo 8 — PDF dos ingressos do próprio associado (404 para os outros). */
export async function GET(request: Request, ctx: RouteContext<"/portal/tickets/[paymentId]/pdf">) {
  const { paymentId } = await ctx.params;
  const memberId = await getPortalMemberId();
  if (!memberId) return new Response("Unauthorized", { status: 401 });
  if (!z.uuid().safeParse(paymentId).success) return new Response("Not found", { status: 404 });
  const download = new URL(request.url).searchParams.get("download") === "1";
  return apiProxy(
    `/portal/tickets/${paymentId}/pdf`,
    { download: download ? "1" : undefined },
    await portalHeaders(memberId),
  );
}
