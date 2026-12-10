import { NextResponse, type NextRequest } from "next/server";

import { HOME_BY_ROLE, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session-token";

/** Páginas e ficheiros acessíveis sem sessão. */
const PUBLIC_EXACT = new Set(["/", "/entrar", "/sair", "/verificar-recibo", "/activar-acesso", "/activar-conta"]);
const PUBLIC_PREFIXES = ["/site/", "/brand/", "/uploads/"];

const LOGIN_PATH = "/entrar";

/** Igual a isPortalDemoEnabled() (lib/portal-session), sem dependências de servidor. */
function portalDemoEnabled(): boolean {
  const mode = process.env.PORTAL_DEMO_MODE;
  if (mode) return mode === "on";
  return process.env.NODE_ENV !== "production";
}

function toLogin(request: NextRequest, profile?: "associado"): NextResponse {
  const { pathname, search } = request.nextUrl;
  const login = new URL(LOGIN_PATH, request.url);
  if (profile) login.searchParams.set("perfil", profile);
  login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

/**
 * Controlo de acesso por perfil:
 * - público: site, login, activação do acesso e verificação de recibos;
 * - /portal/**: sessão de Associado (UC-04) — ou modo de demonstração fora de produção;
 * - resto: sessão de Administrador (UC-A01; a API valida o token em cada pedido).
 * Fora de produção, sem sessão, não bloqueia nada (como a API).
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session && process.env.NODE_ENV !== "production") return NextResponse.next();

  if (pathname === LOGIN_PATH && session) {
    return NextResponse.redirect(new URL(HOME_BY_ROLE[session.role], request.url));
  }
  if (PUBLIC_EXACT.has(pathname) || PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  if (pathname === "/portal" || pathname.startsWith("/portal/")) {
    if (session?.role === "member" || portalDemoEnabled()) return NextResponse.next();
    return toLogin(request, "associado");
  }

  if (session?.role === "admin") return NextResponse.next();
  if (session?.role === "member") {
    return NextResponse.redirect(new URL(HOME_BY_ROLE.member, request.url));
  }
  return toLogin(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico).*)"],
};
