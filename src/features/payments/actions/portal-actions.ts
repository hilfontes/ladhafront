"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { ROUTES } from "@/constants/routes";
import { type ActionResult, INVALID_INPUT, toActionError } from "@/lib/actions/action-result";
import { apiSend } from "@/lib/api/client";
import { SESSION_COOKIE } from "@/lib/auth/session-token";
import {
  getPortalMemberId,
  isPortalDemoEnabled,
  isUuid,
  PORTAL_COOKIE,
  portalHeaders,
} from "@/lib/portal-session";
import {
  paymentMethodSchema,
  paymentQuoteSchema,
  paymentSchema,
  paymentSelectionSchema,
  registerResultSchema,
  type PaymentQuote,
} from "../schemas/payment.schema";
import { readProof } from "./proof";

const NO_SESSION = {
  code: "NO_SESSION",
  message: "A sessão do portal expirou. Escolha de novo o associado.",
  fieldErrors: {},
};

/** TODO(UC-A01/UC-04): login real. Modo de demonstração: escolhe o associado. */
export async function enterPortalAsMember(formData: FormData): Promise<void> {
  const memberId = String(formData.get("memberId") ?? "");
  if (!isPortalDemoEnabled() || !isUuid(memberId)) redirect(ROUTES.portal.demoSignIn);
  (await cookies()).set(PORTAL_COOKIE, memberId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/portal",
    maxAge: 8 * 60 * 60,
  });
  redirect("/portal/payments");
}

export async function leavePortal(): Promise<void> {
  const store = await cookies();
  store.delete({ name: PORTAL_COOKIE, path: "/portal" });
  store.delete(SESSION_COOKIE);
  redirect(ROUTES.portal.signIn);
}

/** UC-09 passo 4 — resumo calculado. */
export async function quoteMyPayment(
  input: z.input<typeof paymentSelectionSchema>,
): Promise<ActionResult<PaymentQuote>> {
  const memberId = await getPortalMemberId();
  if (!memberId) return { error: NO_SESSION };
  const parsed = paymentSelectionSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  const result = await apiSend(
    "POST",
    "/portal/payments/quote",
    { json: parsed.data },
    paymentQuoteSchema,
    await portalHeaders(memberId),
  );
  return result.ok ? { data: result.data } : { error: toActionError(result.problem) };
}

const submitSchema = paymentSelectionSchema.extend({
  method: paymentMethodSchema,
  paidAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reference: z.string().trim().max(100),
  notes: z.string().trim().max(500).nullable(),
  expectedTotal: z.number().min(0),
  resubmissionOf: z.uuid().optional(),
});

/** UC-09 — submeter pagamento com comprovativo. */
export async function submitMyPayment(
  formData: FormData,
): Promise<ActionResult<{ id: string; warning: string | null }>> {
  const memberId = await getPortalMemberId();
  if (!memberId) return { error: NO_SESSION };
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("data") ?? ""));
  } catch {
    return { error: INVALID_INPUT };
  }
  const parsed = submitSchema.safeParse(raw);
  if (!parsed.success) return { error: INVALID_INPUT };
  const proof = readProof(formData);
  if (proof === "invalid") {
    return { error: { ...INVALID_INPUT, fieldErrors: { proof: ["O comprovativo não pode ter mais de 5 MB."] } } };
  }

  const body = new FormData();
  body.set("data", JSON.stringify(parsed.data));
  if (proof) body.set("proof", proof, proof.name);
  const result = await apiSend(
    "POST",
    "/portal/payments",
    { form: body },
    registerResultSchema,
    await portalHeaders(memberId),
  );
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidatePath("/portal/payments");
  return { data: { id: result.data.payment.id, warning: result.data.warning } };
}

/** UC-09 A1 — cancelar submissão pendente. */
export async function cancelMyPayment(paymentId: string): Promise<ActionResult<{ id: string }>> {
  const memberId = await getPortalMemberId();
  if (!memberId) return { error: NO_SESSION };
  if (!isUuid(paymentId)) return { error: INVALID_INPUT };
  const result = await apiSend(
    "POST",
    `/portal/payments/${paymentId}/cancel`,
    undefined,
    paymentSchema,
    await portalHeaders(memberId),
  );
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidatePath("/portal/payments");
  return { data: { id: paymentId } };
}
