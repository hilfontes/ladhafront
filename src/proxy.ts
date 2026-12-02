import { NextResponse, type NextRequest } from "next/server";

/**
 * Protecção PROVISÓRIA por senha (HTTP Basic) enquanto não existe login
 * (UC-A01). Só fica activa quando BASIC_AUTH_USER e BASIC_AUTH_PASSWORD estão
 * definidas (ex.: na Vercel); em desenvolvimento local não pede nada.
 * TODO(UC-A01): apagar este ficheiro quando houver autenticação real.
 */
export function proxy(request: NextRequest) {
  const user = process.env.BASIC_AUTH_USER;
  const password = process.env.BASIC_AUTH_PASSWORD;
  if (!user || !password) return NextResponse.next();

  const header = request.headers.get("authorization") ?? "";
  const [scheme, encoded] = header.split(" ");
  if (scheme === "Basic" && encoded) {
    try {
      const decoded = atob(encoded);
      const separator = decoded.indexOf(":");
      if (
        separator >= 0 &&
        safeEqual(decoded.slice(0, separator), user) &&
        safeEqual(decoded.slice(separator + 1), password)
      ) {
        return NextResponse.next();
      }
    } catch {
      // Base64 inválido: cai no 401.
    }
  }

  return new NextResponse("Autenticação necessária", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="LADHA", charset="UTF-8"' },
  });
}

/** Comparação em tempo constante (evita ataques de temporização). */
function safeEqual(a: string, b: string): boolean {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  let diff = left.length ^ right.length;
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}

export const config = {
  matcher: [
    // Tudo excepto: ficheiros estáticos, imagens optimizadas, marca, favicon e
    // a verificação pública de recibos (QR code impresso nos recibos).
    "/((?!_next/static|_next/image|brand/|favicon\\.ico|verificar-recibo).*)",
  ],
};
