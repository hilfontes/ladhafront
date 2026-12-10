/**
 * Token de sessão PROVISÓRIO (até ao UC-A01): `<exp>.<role>.<assinatura>`,
 * assinado com HMAC-SHA256. Usa só Web Crypto para correr tanto no `proxy`
 * como nas Server Actions. TODO(UC-A01): substituir pelo JWT emitido pela API.
 */

export const SESSION_COOKIE = "ladha_session";
export const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 horas (UC-A01, critério 4.1)

export type SessionRole = "admin";

export interface Session {
  role: SessionRole;
  expiresAt: number;
}

const encoder = new TextEncoder();

/**
 * Segredo de assinatura: SESSION_SECRET ou, na falta dele, derivado da
 * API_KEY (que já é secreta na Vercel). Em desenvolvimento há um valor fixo.
 */
function sessionSecret(): string | null {
  const secret = process.env.SESSION_SECRET || process.env.API_KEY;
  if (secret) return `ladha-session:${secret}`;
  return process.env.NODE_ENV === "production" ? null : "ladha-session:dev-only";
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

function toBase64Url(bytes: ArrayBuffer): string {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> | null {
  try {
    const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

export async function createSessionToken(role: SessionRole, now = Date.now()): Promise<string> {
  const secret = sessionSecret();
  if (!secret) throw new Error("SESSION_SECRET/API_KEY não definido: não é possível criar sessões.");
  const payload = `${now + SESSION_TTL_SECONDS * 1000}.${role}`;
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(payload));
  return `${payload}.${toBase64Url(signature)}`;
}

/** Devolve a sessão se o token for autêntico e não tiver expirado. */
export async function verifySessionToken(token: string | undefined, now = Date.now()): Promise<Session | null> {
  if (!token) return null;
  const secret = sessionSecret();
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [exp, role, signature] = parts;
  const expiresAt = Number(exp);
  if (role !== "admin" || !Number.isSafeInteger(expiresAt) || expiresAt <= now) return null;

  const signatureBytes = fromBase64Url(signature);
  if (!signatureBytes) return null;
  // crypto.subtle.verify compara em tempo constante.
  const valid = await crypto.subtle.verify(
    "HMAC",
    await hmacKey(secret),
    signatureBytes,
    encoder.encode(`${exp}.${role}`),
  );
  return valid ? { role, expiresAt } : null;
}

/** Credenciais do administrador (ADMIN_* ou, por compatibilidade, BASIC_AUTH_*). */
export function adminCredentials(): { user: string; password: string } | null {
  const user = process.env.ADMIN_USER || process.env.BASIC_AUTH_USER;
  const password = process.env.ADMIN_PASSWORD || process.env.BASIC_AUTH_PASSWORD;
  return user && password ? { user, password } : null;
}

/** Só aceita caminhos internos (evita redireccionamentos abertos). */
export function safeNextPath(value: unknown, fallback: string): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value;
}
