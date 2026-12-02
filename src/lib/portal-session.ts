import "server-only";

import { cookies } from "next/headers";

import { env } from "@/lib/env";

/**
 * Sessão de DEMONSTRAÇÃO do portal do associado, enquanto não existe login
 * (UC-A01/UC-04): o associado escolhido fica num cookie httpOnly e a API
 * recebe o id no cabeçalho `x-ladha-member-id` (a API recusa-o em produção).
 * TODO(UC-A01/UC-04): substituir pela sessão real e apagar este ficheiro.
 */
export const PORTAL_COOKIE = "ladha_portal_demo_member";
const PORTAL_HEADER = "x-ladha-member-id";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isPortalDemoEnabled(): boolean {
  if (env.PORTAL_DEMO_MODE) return env.PORTAL_DEMO_MODE === "on";
  return env.NODE_ENV !== "production";
}

/** Id da ficha do associado "com sessão", ou null. */
export async function getPortalMemberId(): Promise<string | null> {
  if (!isPortalDemoEnabled()) return null;
  const value = (await cookies()).get(PORTAL_COOKIE)?.value;
  return value && UUID.test(value) ? value : null;
}

export function portalHeaders(memberId: string): Record<string, string> {
  return { [PORTAL_HEADER]: memberId };
}

export function isUuid(value: string): boolean {
  return UUID.test(value);
}
