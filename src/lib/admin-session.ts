import "server-only";

import { cookies } from "next/headers";

import { type AdminSession, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session-token";

/** Sessão do administrador (UC-A01), ou null (ex.: desenvolvimento sem login). */
export async function getAdminSession(): Promise<AdminSession | null> {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  return session?.role === "admin" ? session : null;
}

export const ADMIN_ROLE_LABEL = { SUPER_ADMIN: "Super Admin", ADMIN: "Administrador" } as const;
