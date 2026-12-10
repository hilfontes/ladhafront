"use server";

import { createHash, timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { ROUTES } from "@/constants/routes";
import {
  adminCredentials,
  createSessionToken,
  safeNextPath,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
} from "@/lib/auth/session-token";
import { logger } from "@/lib/logger";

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
  const destination = safeNextPath(next, ROUTES.dashboard);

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

  (await cookies()).set(SESSION_COOKIE, await createSessionToken("admin"), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  logger.info({ username }, "Admin login succeeded");
  redirect(destination);
}

export async function signOut(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect(ROUTES.home);
}
