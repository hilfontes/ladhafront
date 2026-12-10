/**
 * Cookie de sessão do site: `<payload base64url>.<HMAC-SHA256>`.
 * - Administrador (UC-A01): guarda o token da sessão emitido pela API
 *   (/auth/admin/login + 2FA), o nome, o perfil e o tempo de inactividade.
 * - Associado (UC-04): guarda o id da ficha e o token emitido pela API
 *   (/portal-auth/login), que é reenviado à API em cada pedido do portal.
 * Usa só Web Crypto para correr tanto no `proxy` como nas Server Actions.
 */

export const SESSION_COOKIE = "ladha_session";
export const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 horas (UC-A01, critério 4.1)

export type SessionRole = "admin" | "member";

export interface AdminSession {
  role: "admin";
  expiresAt: number;
  adminId: string;
  name: string;
  adminRole: "SUPER_ADMIN" | "ADMIN";
  /** Token da API (Authorization: Bearer) — nunca sai do servidor. */
  apiToken: string;
  /** UC-A03 — minutos de inactividade até terminar a sessão. */
  idleTimeoutMinutes: number;
}

export interface MemberSession {
  role: "member";
  expiresAt: number;
  memberId: string;
  memberName: string;
  /** Token da API (Authorization: Bearer) — nunca sai do servidor. */
  apiToken: string;
}

export type Session = AdminSession | MemberSession;

/** Para onde vai cada perfil depois do login. */
export const HOME_BY_ROLE: Record<SessionRole, string> = {
  admin: "/dashboard",
  member: "/portal/payments",
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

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

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  let binary = "";
  for (const byte of bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)) binary += String.fromCharCode(byte);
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

type SessionInput = Omit<AdminSession, "expiresAt"> | Omit<MemberSession, "expiresAt">;

export async function createSessionToken(
  input: SessionInput,
  { now = Date.now(), expiresAt }: { now?: number; expiresAt?: number } = {},
): Promise<string> {
  const secret = sessionSecret();
  if (!secret) throw new Error("SESSION_SECRET/API_KEY não definido: não é possível criar sessões.");
  const session = { ...input, expiresAt: expiresAt ?? now + SESSION_TTL_SECONDS * 1000 };
  const payload = toBase64Url(encoder.encode(JSON.stringify(session)));
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(payload));
  return `${payload}.${toBase64Url(signature)}`;
}

/** Devolve a sessão se o token for autêntico e não tiver expirado. */
export async function verifySessionToken(token: string | undefined, now = Date.now()): Promise<Session | null> {
  if (!token) return null;
  const secret = sessionSecret();
  if (!secret) return null;

  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const signatureBytes = fromBase64Url(signature);
  const payloadBytes = fromBase64Url(payload);
  if (!signatureBytes || !payloadBytes) return null;

  // crypto.subtle.verify compara em tempo constante.
  const valid = await crypto.subtle.verify("HMAC", await hmacKey(secret), signatureBytes, encoder.encode(payload));
  if (!valid) return null;

  try {
    const session = JSON.parse(decoder.decode(payloadBytes)) as Session;
    if (!Number.isSafeInteger(session.expiresAt) || session.expiresAt <= now) return null;
    if (
      session.role === "admin" &&
      typeof session.adminId === "string" &&
      typeof session.apiToken === "string" &&
      (session.adminRole === "SUPER_ADMIN" || session.adminRole === "ADMIN")
    ) {
      return session;
    }
    if (
      session.role === "member" &&
      typeof session.memberId === "string" &&
      typeof session.apiToken === "string" &&
      typeof session.memberName === "string"
    ) {
      return session;
    }
    return null;
  } catch {
    return null;
  }
}

/** Só aceita caminhos internos (evita redireccionamentos abertos). */
export function safeNextPath(value: unknown, fallback: string): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value;
}
