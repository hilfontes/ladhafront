import "server-only";

import { cookies } from "next/headers";

import { SESSION_COOKIE, type MemberSession, verifySessionToken } from "@/lib/auth/session-token";
import { env } from "@/lib/env";

/**
 * Sessão do associado no portal (UC-04): cookie `ladha_session` com o perfil
 * Associado, criado em /entrar. A API recebe o token em `Authorization`.
 *
 * Fora de produção existe ainda o modo de DEMONSTRAÇÃO: escolhe-se o associado
 * em /portal/sign-in (cookie próprio) e a API recebe o id no cabeçalho
 * `x-ladha-member-id`, que ela recusa em produção.
 */
export const PORTAL_COOKIE = "ladha_portal_demo_member";
const PORTAL_HEADER = "x-ladha-member-id";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isPortalDemoEnabled(): boolean {
  if (env.PORTAL_DEMO_MODE) return env.PORTAL_DEMO_MODE === "on";
  return env.NODE_ENV !== "production";
}

/** Sessão real do associado (login em /entrar), ou null. */
export async function getMemberSession(): Promise<MemberSession | null> {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  return session?.role === "member" ? session : null;
}

/** Id da ficha do associado com sessão (real ou de demonstração), ou null. */
export async function getPortalMemberId(): Promise<string | null> {
  const session = await getMemberSession();
  if (session) return session.memberId;
  if (!isPortalDemoEnabled()) return null;
  const value = (await cookies()).get(PORTAL_COOKIE)?.value;
  return value && UUID.test(value) ? value : null;
}

/** Cabeçalhos que identificam o associado perante a API. */
export async function portalHeaders(memberId: string): Promise<Record<string, string>> {
  const session = await getMemberSession();
  if (session?.memberId === memberId) return { Authorization: `Bearer ${session.apiToken}` };
  return { [PORTAL_HEADER]: memberId };
}

export function isUuid(value: string): boolean {
  return UUID.test(value);
}
