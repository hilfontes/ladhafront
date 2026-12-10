import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { apiSend } from "@/lib/api/client";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session-token";
import { PORTAL_COOKIE } from "@/lib/portal-session";

const REASONS = new Set(["saida", "sessao", "inactividade", "outro-dispositivo"]);

/**
 * UC-A03 — terminar a sessão (manual, por inactividade ou porque o servidor a
 * terminou). Regista o logout na API quando é o próprio utilizador a sair.
 */
export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("motivo") ?? "saida";
  const reason = REASONS.has(raw) ? raw : "saida";
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (session?.role === "admin" && reason === "saida") {
    // Melhor esforço: se a sessão já tiver terminado no servidor, a API responde 401.
    await apiSend("POST", "/auth/admin/logout", undefined, z.unknown());
  }

  const login = new URL("/entrar", request.url);
  if (session?.role === "member") login.searchParams.set("perfil", "associado");
  login.searchParams.set("motivo", reason);

  const response = NextResponse.redirect(login);
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.set({ name: PORTAL_COOKIE, value: "", path: "/portal", maxAge: 0 });
  return response;
}
