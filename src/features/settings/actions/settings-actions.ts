"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { type ActionResult, INVALID_INPUT, toActionError } from "@/lib/actions/action-result";
import { MAX_TWO_FACTOR_EXEMPTION_DAYS } from "../constants";
import { siteContentSchema } from "@/features/site/content";
import { apiGet, apiSend } from "@/lib/api/client";
import {
  adminHistorySchema,
  adminUserInputSchema,
  adminUserSchema,
  bankAccountInputSchema,
  billingConfigInputSchema,
  billingSettingsSchema,
  feeTableImpactSchema,
  feeTableInputSchema,
  organizationInputSchema,
  organizationSchema,
  referenceTablesSchema,
  siteSettingsSchema,
  systemParametersInputSchema,
  systemParametersSchema,
  termsSchema,
  type AdminHistory,
  type FeeTableImpact,
} from "../schemas/settings.schema";

const MAX_LOGO_BYTES = 1024 * 1024;
type Ok = ActionResult<{ ok: true }>;

function done(path: string): { data: { ok: true } } {
  revalidatePath(path);
  return { data: { ok: true } };
}

async function send<T extends z.ZodType>(
  method: "POST" | "PUT" | "DELETE",
  path: string,
  json: unknown,
  schema: T,
  revalidate: string,
): Promise<Ok> {
  const result = await apiSend(method, path, json === undefined ? undefined : { json }, schema);
  if (!result.ok) return { error: toActionError(result.problem) };
  return done(revalidate);
}

// ─── UC-06 — Jóia e Quotas ──────────────────────────────────────────────────

/** ECR-08a passo 4 — impacto da nova tabela. */
export async function previewFeeTable(input: z.input<typeof feeTableInputSchema>): Promise<ActionResult<FeeTableImpact>> {
  const parsed = feeTableInputSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  const result = await apiSend("POST", "/settings/billing/fee-tables/preview", { json: parsed.data }, feeTableImpactSchema);
  return result.ok ? { data: result.data } : { error: toActionError(result.problem) };
}

export async function createFeeTable(input: z.input<typeof feeTableInputSchema>): Promise<Ok> {
  const parsed = feeTableInputSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  return send("POST", "/settings/billing/fee-tables", parsed.data, billingSettingsSchema, "/settings/billing");
}

export async function deleteFeeTable(id: string): Promise<Ok> {
  if (!z.uuid().safeParse(id).success) return { error: INVALID_INPUT };
  return send("DELETE", `/settings/billing/fee-tables/${id}`, undefined, billingSettingsSchema, "/settings/billing");
}

export async function updateBillingConfig(input: z.input<typeof billingConfigInputSchema>): Promise<Ok> {
  const parsed = billingConfigInputSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  return send("PUT", "/settings/billing", parsed.data, billingSettingsSchema, "/settings/billing");
}

export async function saveBankAccount(id: string | null, input: z.input<typeof bankAccountInputSchema>): Promise<Ok> {
  const parsed = bankAccountInputSchema.safeParse(input);
  if (!parsed.success || (id !== null && !z.uuid().safeParse(id).success)) return { error: INVALID_INPUT };
  return id
    ? send("PUT", `/settings/billing/bank-accounts/${id}`, parsed.data, billingSettingsSchema, "/settings/billing")
    : send("POST", "/settings/billing/bank-accounts", parsed.data, billingSettingsSchema, "/settings/billing");
}

// ─── UC-19 — Organização ────────────────────────────────────────────────────

export async function updateOrganization(input: z.input<typeof organizationInputSchema>): Promise<Ok> {
  const parsed = organizationInputSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  return send("PUT", "/settings/organization", parsed.data, organizationSchema, "/settings/organization");
}

/** UC-19 — textos e nomes do menu do site público (a página inicial lê-os em cada pedido). */
export async function updateSiteContent(input: z.input<typeof siteContentSchema>): Promise<Ok> {
  const parsed = siteContentSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  return send("PUT", "/settings/site", parsed.data, siteSettingsSchema, "/settings/organization");
}

/** Logótipo: `logo` no FormData; sem ficheiro = voltar ao logótipo de origem. */
export async function changeLogo(formData: FormData): Promise<Ok> {
  const logo = formData.get("logo");
  if (logo instanceof File && logo.size > 0) {
    if (logo.size > MAX_LOGO_BYTES) {
      return { error: { ...INVALID_INPUT, fieldErrors: { logo: ["O logótipo tem de ter até 1 MB."] } } };
    }
    const body = new FormData();
    body.set("logo", logo, logo.name);
    const result = await apiSend("POST", "/settings/organization/logo", { form: body }, organizationSchema);
    if (!result.ok) return { error: toActionError(result.problem) };
    return done("/settings/organization");
  }
  return send("DELETE", "/settings/organization/logo", undefined, organizationSchema, "/settings/organization");
}

// ─── UC-19 — Parâmetros, termos, tabelas ────────────────────────────────────

export async function updateSystemParameters(input: z.input<typeof systemParametersInputSchema>): Promise<Ok> {
  const parsed = systemParametersInputSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  return send("PUT", "/settings/system", parsed.data, systemParametersSchema, "/settings/system");
}

const termsInput = z.object({ title: z.string().max(200), content: z.string().max(60_000) });

export async function publishTerms(input: z.input<typeof termsInput>): Promise<Ok> {
  const parsed = termsInput.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  return send("POST", "/settings/terms", parsed.data, termsSchema, "/settings/terms");
}

const municipalityInput = z.object({ provinceId: z.number().int().positive(), name: z.string().max(100) });

export async function saveMunicipality(id: number | null, input: z.input<typeof municipalityInput>): Promise<Ok> {
  const parsed = municipalityInput.safeParse(input);
  if (!parsed.success || (id !== null && !(Number.isInteger(id) && id > 0))) return { error: INVALID_INPUT };
  return id
    ? send("PUT", `/settings/reference/municipalities/${id}`, parsed.data, referenceTablesSchema, "/settings/reference")
    : send("POST", "/settings/reference/municipalities", parsed.data, referenceTablesSchema, "/settings/reference");
}

// ─── UC-19 — Administradores ────────────────────────────────────────────────

/** Sem servidor de email, a API devolve a ligação de activação / nova password. */
const adminUserWithLinkSchema = adminUserSchema.extend({
  activationUrl: z.string().optional(),
  activationExpiresAt: z.string().optional(),
});
export type AdminLink = { activationUrl?: string; activationExpiresAt?: string };

async function sendWithLink(method: "POST" | "PUT", path: string, json: unknown): Promise<ActionResult<AdminLink>> {
  const result = await apiSend(method, path, { json }, adminUserWithLinkSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidatePath("/settings/users");
  return { data: { activationUrl: result.data.activationUrl, activationExpiresAt: result.data.activationExpiresAt } };
}

export async function saveAdminUser(
  id: string | null,
  input: z.input<typeof adminUserInputSchema>,
): Promise<ActionResult<AdminLink>> {
  const parsed = adminUserInputSchema.safeParse(input);
  if (!parsed.success || (id !== null && !z.uuid().safeParse(id).success)) return { error: INVALID_INPUT };
  return id ? sendWithLink("PUT", `/admin-users/${id}`, parsed.data) : sendWithLink("POST", "/admin-users", parsed.data);
}

const ACTIONS = [
  "deactivate",
  "reactivate",
  "unlock",
  "force-logout",
  "resend-invite",
  "reset-password",
  "reset-2fa",
] as const;
export type AdminUserAction = (typeof ACTIONS)[number];

/** UC-19 passo 5 e UC-A04 (desbloquear exige motivo). */
export async function adminUserAction(
  id: string,
  action: AdminUserAction,
  reason?: string,
): Promise<ActionResult<AdminLink>> {
  if (!z.uuid().safeParse(id).success || !ACTIONS.includes(action)) return { error: INVALID_INPUT };
  return sendWithLink("POST", `/admin-users/${id}/${action}`, reason ? { reason } : {});
}

const exemptionInputSchema = z.object({
  days: z.number().int().min(1).max(MAX_TWO_FACTOR_EXEMPTION_DAYS),
  reason: z.string().trim().max(300),
  password: z.string().max(200).optional(),
  code: z.string().max(10).optional(),
});

/** Isenção temporária do 2FA (só o Super Admin; a si próprio: password + código). */
export async function grantTwoFactorExemption(
  id: string,
  input: z.input<typeof exemptionInputSchema>,
): Promise<ActionResult<{ ok: true }>> {
  const parsed = exemptionInputSchema.safeParse(input);
  if (!parsed.success || !z.uuid().safeParse(id).success) return { error: INVALID_INPUT };
  const result = await apiSend("POST", `/admin-users/${id}/two-factor-exemption`, { json: parsed.data }, adminUserSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidatePath("/", "layout");
  return { data: { ok: true } };
}

/** Termina já a isenção do 2FA. */
export async function revokeTwoFactorExemption(id: string): Promise<ActionResult<{ ok: true }>> {
  if (!z.uuid().safeParse(id).success) return { error: INVALID_INPUT };
  const result = await apiSend("DELETE", `/admin-users/${id}/two-factor-exemption`, undefined, adminUserSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidatePath("/", "layout");
  return { data: { ok: true } };
}

/** UC-A03 4.1 — sessões activas de todos os administradores. */
const activeSessionsSchema = z.array(
  z.object({
    id: z.string(),
    adminUserId: z.string(),
    fullName: z.string(),
    email: z.string(),
    role: z.string(),
    startedAt: z.string(),
    lastSeenAt: z.string(),
    ipAddress: z.string().nullable(),
    userAgent: z.string().nullable(),
  }),
);
export type ActiveAdminSession = z.infer<typeof activeSessionsSchema>[number];

export async function loadActiveAdminSessions(): Promise<ActiveAdminSession[]> {
  try {
    return await apiGet("/auth/admin/sessions/active", activeSessionsSchema);
  } catch {
    return [];
  }
}

export async function endAdminSession(sessionId: string): Promise<Ok> {
  if (!z.uuid().safeParse(sessionId).success) return { error: INVALID_INPUT };
  return send("POST", `/auth/admin/sessions/${sessionId}/end`, undefined, z.unknown(), "/settings/users");
}

export async function loadAdminHistory(id: string): Promise<AdminHistory> {
  if (!z.uuid().safeParse(id).success) return [];
  try {
    return await apiGet(`/admin-users/${id}/history`, adminHistorySchema);
  } catch {
    return [];
  }
}
