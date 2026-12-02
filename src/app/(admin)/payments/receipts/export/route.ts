import { apiProxy } from "@/lib/api/client";

const ALLOWED = ["status", "type", "method", "from", "to", "search", "memberId"] as const;

/** UC-12 — exportação CSV da lista de recibos filtrada (auditada na API). */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = Object.fromEntries(ALLOWED.map((key) => [key, params.get(key) ?? undefined]));
  return apiProxy("/receipts/export", query);
}
