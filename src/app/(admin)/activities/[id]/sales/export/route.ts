import { z } from "zod";

import { apiProxy } from "@/lib/api/client";

/** ECR-19 — lista de compradores em CSV ou PDF. */
export async function GET(request: Request, ctx: RouteContext<"/activities/[id]/sales/export">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  const format = new URL(request.url).searchParams.get("format") === "pdf" ? "pdf" : "csv";
  return apiProxy(`/activities/${id}/sales/export`, { format });
}
