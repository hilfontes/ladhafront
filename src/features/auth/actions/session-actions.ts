"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { ROUTES } from "@/constants/routes";
import { apiSend } from "@/lib/api/client";
import {
  createSessionToken,
  HOME_BY_ROLE,
  safeNextPath,
  SESSION_COOKIE,
  verifySessionToken,
} from "@/lib/auth/session-token";
import { PORTAL_COOKIE } from "@/lib/portal-session";

async function setSessionCookie(token: string, expiresAtMs: number): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.max(60, Math.floor((expiresAtMs - Date.now()) / 1000)),
  });
  // Uma sessão real substitui a de demonstração do portal.
  store.delete({ name: PORTAL_COOKIE, path: "/portal" });
}

async function currentSession() {
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

function lockedMessage(prefix: string, lockedUntil: unknown): string {
  if (typeof lockedUntil !== "string") return prefix;
  const until = new Intl.DateTimeFormat("pt-AO", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Luanda",
  }).format(new Date(lockedUntil));
  return `${prefix} Tente novamente depois das ${until}.`;
}

// ─── Login único (UC-A01): o perfil vem das credenciais ─────────────────────

export interface SignInState {
  error?: string;
  identifier?: string;
  /** Administrador: passo do 2FA (ausente = pedir as credenciais). */
  step?: "TOTP" | "TOTP_SETUP";
  challengeToken?: string;
  qrDataUrl?: string;
  secret?: string;
}

const adminSessionSchema = z.object({
  accessToken: z.string().min(20),
  expiresAt: z.string(),
  previousSessionEnded: z.boolean(),
  idleTimeoutMinutes: z.number().int().positive(),
  admin: z.object({
    id: z.string(),
    fullName: z.string(),
    email: z.string(),
    role: z.enum(["SUPER_ADMIN", "ADMIN"]),
  }),
});

const memberSessionSchema = z.object({
  accessToken: z.string().min(20),
  expiresAt: z.string(),
  member: z.object({ id: z.string(), fullName: z.string(), memberNumber: z.number().int(), status: z.string() }),
});

/** POST /auth/login — administrador (com o passo seguinte) ou associado. */
const signInResultSchema = z.union([
  z.object({ profile: z.literal("member"), session: memberSessionSchema }),
  z.object({ profile: z.literal("admin"), step: z.literal("SESSION"), session: adminSessionSchema }),
  z.object({ profile: z.literal("admin"), step: z.literal("TOTP"), challengeToken: z.string() }),
  z.object({
    profile: z.literal("admin"),
    step: z.literal("TOTP_SETUP"),
    challengeToken: z.string(),
    otpauthUrl: z.string(),
    qrDataUrl: z.string(),
    secret: z.string(),
  }),
]);

/** Para onde vai cada perfil: respeita `next` só se for da área desse perfil. */
function destination(role: "admin" | "member", next: FormDataEntryValue | null, previousSessionEnded = false): string {
  const wanted = safeNextPath(next, HOME_BY_ROLE[role]);
  const inPortal = wanted.startsWith("/portal");
  const base = (role === "member") === inPortal ? wanted : HOME_BY_ROLE[role];
  if (!previousSessionEnded) return base;
  // UC-A03 2.1.2 — avisar que a sessão no outro dispositivo terminou.
  return `${base}${base.includes("?") ? "&" : "?"}sessao=outro-dispositivo`;
}

async function startAdminSession(session: z.infer<typeof adminSessionSchema>, next: FormDataEntryValue | null): Promise<never> {
  const expiresAtMs = Date.parse(session.expiresAt);
  await setSessionCookie(
    await createSessionToken(
      {
        role: "admin",
        adminId: session.admin.id,
        name: session.admin.fullName,
        adminRole: session.admin.role,
        apiToken: session.accessToken,
        idleTimeoutMinutes: session.idleTimeoutMinutes,
      },
      { expiresAt: expiresAtMs },
    ),
    expiresAtMs,
  );
  redirect(destination("admin", next, session.previousSessionEnded));
}

async function startMemberSession(session: z.infer<typeof memberSessionSchema>, next: FormDataEntryValue | null): Promise<never> {
  const expiresAtMs = Date.parse(session.expiresAt);
  await setSessionCookie(
    await createSessionToken(
      {
        role: "member",
        memberId: session.member.id,
        memberName: session.member.fullName,
        apiToken: session.accessToken,
      },
      { expiresAt: expiresAtMs },
    ),
    expiresAtMs,
  );
  redirect(destination("member", next));
}

export async function signIn(prev: SignInState, formData: FormData): Promise<SignInState> {
  const next = formData.get("next");

  // Administrador, passo 2 — código da aplicação autenticadora.
  if (formData.has("code")) {
    const code = String(formData.get("code") ?? "").replace(/\s/g, "");
    const challengeToken = String(formData.get("challengeToken") ?? "");
    if (!/^\d{6}$/.test(code)) return { ...prev, error: "Indique o código de 6 dígitos." };
    const result = await apiSend("POST", "/auth/admin/2fa", { json: { challengeToken, code } }, adminSessionSchema);
    if (!result.ok) {
      const { problem } = result;
      if (problem.code === "CHALLENGE_EXPIRED") return { identifier: prev.identifier, error: problem.message };
      if (problem.code === "TWO_FACTOR_LOCKED") {
        return { identifier: prev.identifier, error: lockedMessage(problem.message, problem.extensions.lockedUntil) };
      }
      return { ...prev, error: problem.message };
    }
    return startAdminSession(result.data, next);
  }

  // Passo 1 — email ou Nº de associado + password.
  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!identifier) return { identifier, error: "Indique o email ou o Nº de associado." };
  if (!password) return { identifier, error: "Indique a password." };

  const result = await apiSend("POST", "/auth/login", { json: { identifier, password } }, signInResultSchema);
  if (!result.ok) {
    const { problem } = result;
    if (problem.code === "ACCOUNT_LOCKED") {
      return {
        identifier,
        error: lockedMessage("Conta bloqueada após várias tentativas falhadas.", problem.extensions.lockedUntil),
      };
    }
    return { identifier, error: problem.message };
  }

  const login = result.data;
  if (login.profile === "member") return startMemberSession(login.session, next);
  if (login.step === "SESSION") return startAdminSession(login.session, next);
  if (login.step === "TOTP") return { identifier, step: "TOTP", challengeToken: login.challengeToken };
  return {
    identifier,
    step: "TOTP_SETUP",
    challengeToken: login.challengeToken,
    qrDataUrl: login.qrDataUrl,
    secret: login.secret,
  };
}

// ─── Sair e estado da sessão (UC-A03) ───────────────────────────────────────

export type SessionCheck = { ok: true } | { ok: false; reason: "sessao" | "inactividade" | "outro-dispositivo" };

/** "Manter sessão activa" e verificação a cada navegação (o servidor é a autoridade). */
export async function pingAdminSession(): Promise<SessionCheck> {
  const session = await currentSession();
  if (session?.role !== "admin") return { ok: true };
  const result = await apiSend("POST", "/auth/admin/ping", undefined, z.unknown());
  if (result.ok) return { ok: true };
  if (result.problem.status !== 401) return { ok: true }; // API em baixo: não termina a sessão
  const message = result.problem.message;
  if (/inactividade/i.test(message)) return { ok: false, reason: "inactividade" };
  if (/outro dispositivo/i.test(message)) return { ok: false, reason: "outro-dispositivo" };
  return { ok: false, reason: "sessao" };
}

// ─── Activação / nova password ──────────────────────────────────────────────

export interface ActivationState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

const passwordPairSchema = z
  .object({
    token: z.string().min(10),
    password: z.string(),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "As passwords não coincidem.",
  });

function fieldErrorsOf(error: z.ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) (fieldErrors[String(issue.path[0])] ??= []).push(issue.message);
  return fieldErrors;
}

/** UC-04 (ECR-06) — activação do acesso do associado. */
export async function activateAccess(_prev: ActivationState, formData: FormData): Promise<ActivationState> {
  const parsed = passwordPairSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password") ?? "",
    confirmPassword: formData.get("confirmPassword") ?? "",
  });
  const acceptTerms = formData.get("acceptTerms") === "on";
  if (!parsed.success || !acceptTerms) {
    return {
      fieldErrors: {
        ...(parsed.success ? {} : fieldErrorsOf(parsed.error)),
        ...(acceptTerms ? {} : { acceptTerms: ["Tem de aceitar os Termos e a Política de Privacidade."] }),
      },
    };
  }
  const { token, password } = parsed.data;
  const result = await apiSend(
    "POST",
    "/portal-auth/activate",
    { json: { token, password, acceptTerms } },
    z.object({ memberNumber: z.number().int(), email: z.string() }),
  );
  if (!result.ok) return { error: result.problem.message, fieldErrors: result.problem.fieldErrors };
  // Redirecciona: ao redesenhar esta página o token (já usado) seria inválido.
  redirect(`${ROUTES.signIn}?activado=1`);
}

/** UC-19 / UC-A02 — activação da conta de administrador ou nova password. */
export async function activateAdminAccount(_prev: ActivationState, formData: FormData): Promise<ActivationState> {
  const parsed = passwordPairSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password") ?? "",
    confirmPassword: formData.get("confirmPassword") ?? "",
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error) };
  const { token, password } = parsed.data;
  const result = await apiSend("POST", "/auth/admin/activate", { json: { token, password } }, z.object({ email: z.string() }));
  if (!result.ok) return { error: result.problem.message, fieldErrors: result.problem.fieldErrors };
  redirect(`${ROUTES.signIn}?activado=1`);
}

/** Alterar a própria password (as outras sessões terminam). */
export async function changeAdminPassword(_prev: ActivationState & { done?: boolean }, formData: FormData) {
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  if (newPassword !== String(formData.get("confirmPassword") ?? "")) {
    return { fieldErrors: { confirmPassword: ["As passwords não coincidem."] } };
  }
  const result = await apiSend("PUT", "/auth/admin/password", { json: { currentPassword, newPassword } }, z.unknown());
  if (!result.ok) return { error: result.problem.message, fieldErrors: result.problem.fieldErrors };
  return { done: true };
}
