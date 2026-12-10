"use server";

import { createHash, timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { ROUTES } from "@/constants/routes";
import { apiSend } from "@/lib/api/client";
import {
  adminCredentials,
  createSessionToken,
  HOME_BY_ROLE,
  safeNextPath,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
} from "@/lib/auth/session-token";
import { logger } from "@/lib/logger";
import { PORTAL_COOKIE } from "@/lib/portal-session";

export interface LoginState {
  error?: string;
  username?: string;
}

const loginSchema = z.object({
  username: z.string().trim().min(1, "Indique o utilizador."),
  password: z.string().min(1, "Indique a senha."),
  next: z.string().optional(),
});

/** Atraso fixo nas falhas: abranda tentativas automáticas de adivinhar a senha. */
const FAILURE_DELAY_MS = 900;

function sameSecret(a: string, b: string): boolean {
  // Hash primeiro para comparar buffers do mesmo tamanho em tempo constante.
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}

async function setSessionCookie(token: string, maxAgeSeconds: number): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.max(60, Math.floor(maxAgeSeconds)),
  });
  // Uma sessão real substitui a de demonstração do portal.
  store.delete({ name: PORTAL_COOKIE, path: "/portal" });
}

/** Login do Administrador (provisório até ao UC-A01). */
export async function signInAdmin(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos.", username: String(formData.get("username") ?? "") };
  }
  const { username, password, next } = parsed.data;
  const destination = adminDestination(next);

  const credentials = adminCredentials();
  if (!credentials) {
    // Desenvolvimento local sem credenciais: o proxy não bloqueia nada.
    if (process.env.NODE_ENV !== "production") redirect(destination);
    logger.error({}, "Admin login is not configured (ADMIN_USER/ADMIN_PASSWORD)");
    return { error: "O acesso ainda não está configurado. Contacte o suporte técnico.", username };
  }

  const userOk = sameSecret(username.toLowerCase(), credentials.user.toLowerCase());
  const passwordOk = sameSecret(password, credentials.password);
  if (!userOk || !passwordOk) {
    await new Promise((resolve) => setTimeout(resolve, FAILURE_DELAY_MS));
    logger.warn({ username }, "Admin login failed");
    return { error: "Utilizador ou senha incorrectos.", username };
  }

  await setSessionCookie(await createSessionToken({ role: "admin" }), SESSION_TTL_SECONDS);
  logger.info({ username }, "Admin login succeeded");
  redirect(destination);
}

const memberSessionSchema = z.object({
  accessToken: z.string().min(20),
  expiresAt: z.string(),
  member: z.object({ id: z.string(), fullName: z.string(), memberNumber: z.number().int(), status: z.string() }),
});

/** Login do Associado (UC-04/UC-A01): a API valida e devolve o token da sessão. */
export async function signInMember(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    username: formData.get("identifier"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.path[0] === "username" ? "Indique o email ou o Nº de associado." : "Indique a password.";
    return { error: message, username: String(formData.get("identifier") ?? "") };
  }
  const { username: identifier, password, next } = parsed.data;

  const result = await apiSend(
    "POST",
    "/portal-auth/login",
    { json: { identifier, password } },
    memberSessionSchema,
  );
  if (!result.ok) {
    const { problem } = result;
    if (problem.code === "ACCOUNT_LOCKED" && typeof problem.extensions.lockedUntil === "string") {
      const until = new Intl.DateTimeFormat("pt-AO", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Africa/Luanda",
      }).format(new Date(problem.extensions.lockedUntil));
      return { error: `Conta bloqueada após várias tentativas falhadas. Tente novamente depois das ${until}.`, username: identifier };
    }
    return { error: problem.message, username: identifier };
  }

  const { accessToken, expiresAt, member } = result.data;
  const expiresAtMs = Date.parse(expiresAt);
  await setSessionCookie(
    await createSessionToken(
      { role: "member", memberId: member.id, memberName: member.fullName, apiToken: accessToken },
      { expiresAt: expiresAtMs },
    ),
    (expiresAtMs - Date.now()) / 1000,
  );
  const destination = safeNextPath(next, HOME_BY_ROLE.member);
  redirect(destination.startsWith("/portal") ? destination : HOME_BY_ROLE.member);
}

export async function signOut(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete({ name: PORTAL_COOKIE, path: "/portal" });
  redirect(ROUTES.home);
}

/** O administrador não deve ser enviado para o portal (nem o contrário). */
function adminDestination(next: string | undefined): string {
  const destination = safeNextPath(next, HOME_BY_ROLE.admin);
  return destination.startsWith("/portal") ? HOME_BY_ROLE.admin : destination;
}

// ─── UC-04 (ECR-06): activar o acesso / definir nova password ──────────────

export interface ActivationState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

const activationSchema = z
  .object({
    token: z.string().min(10),
    password: z.string(),
    confirmPassword: z.string(),
    acceptTerms: z.boolean(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "As passwords não coincidem.",
  });

export async function activateAccess(_prev: ActivationState, formData: FormData): Promise<ActivationState> {
  const parsed = activationSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password") ?? "",
    confirmPassword: formData.get("confirmPassword") ?? "",
    acceptTerms: formData.get("acceptTerms") === "on",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) (fieldErrors[String(issue.path[0])] ??= []).push(issue.message);
    return { fieldErrors };
  }
  const { token, password, acceptTerms } = parsed.data;
  const result = await apiSend(
    "POST",
    "/portal-auth/activate",
    { json: { token, password, acceptTerms } },
    z.object({ memberNumber: z.number().int(), email: z.string() }),
  );
  if (!result.ok) {
    return { error: result.problem.message, fieldErrors: result.problem.fieldErrors };
  }
  // Redirecciona: ao redesenhar esta página o token (já usado) seria inválido.
  redirect(`${ROUTES.signIn}?perfil=associado&activado=1`);
}
