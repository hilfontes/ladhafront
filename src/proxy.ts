import { NextResponse, type NextRequest } from "next/server";

import { adminCredentials, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session-token";

/** Páginas e ficheiros acessíveis sem sessão. */
const PUBLIC_EXACT = new Set(["/", "/entrar", "/verificar-recibo"]);
const PUBLIC_PREFIXES = ["/site/", "/brand/", "/uploads/"];

const LOGIN_PATH = "/entrar";
const AFTER_LOGIN_PATH = "/dashboard";

/**
 * Controlo de acesso PROVISÓRIO enquanto não existe o UC-A01: tudo o que não
 * é público exige a sessão de administrador criada em /entrar. Sem
 * credenciais configuradas (desenvolvimento local) não bloqueia nada.
 * TODO(UC-A01): validar o JWT da API e o perfil (Administrador/Associado).
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!adminCredentials()) return NextResponse.next();

  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === LOGIN_PATH && session) {
    return NextResponse.redirect(new URL(AFTER_LOGIN_PATH, request.url));
  }
  if (PUBLIC_EXACT.has(pathname) || PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }
  if (session) return NextResponse.next();

  const login = new URL(LOGIN_PATH, request.url);
  login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico).*)"],
};
