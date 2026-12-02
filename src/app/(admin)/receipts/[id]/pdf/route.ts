import { z } from "zod";

import { apiProxy } from "@/lib/api/client";

/** PDF do recibo (UC-12): `?download=1` descarrega; senão abre no browser. */
export async function GET(request: Request, ctx: RouteContext<"/receipts/[id]/pdf">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  const download = new URL(request.url).searchParams.get("download") === "1";
  return apiProxy(`/receipts/${id}/pdf`, { download: download ? "1" : undefined });
}
