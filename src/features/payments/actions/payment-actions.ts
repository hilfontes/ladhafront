"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { type ActionResult, INVALID_INPUT, toActionError } from "@/lib/actions/action-result";
import { apiGet, apiSend } from "@/lib/api/client";
import { readProof } from "./proof";
import {
  batchConfirmResultSchema,
  paymentMethodSchema,
  paymentQuoteSchema,
  paymentSelectionSchema,
  paymentSchema,
  registerResultSchema,
  rejectionReasonSchema,
  type BatchConfirmResult,
  type PaymentQuote,
} from "../schemas/payment.schema";

const calendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const quoteSchema = paymentSelectionSchema.extend({ memberId: z.uuid() });

/** UC-08 passo 5 — cálculo dos meses e do valor (no backend). */
export async function quotePayment(input: z.input<typeof quoteSchema>): Promise<ActionResult<PaymentQuote>> {
  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  const result = await apiSend("POST", "/payments/quote", { json: parsed.data }, paymentQuoteSchema);
  return result.ok ? { data: result.data } : { error: toActionError(result.problem) };
}

const registerSchema = quoteSchema.extend({
  method: paymentMethodSchema,
  paidAt: calendarDate,
  reference: z.string().trim().max(100).nullable(),
  destinationAccountId: z.uuid().nullable(),
  notes: z.string().trim().max(500).nullable(),
  expectedTotal: z.number().min(0),
  confirmNow: z.boolean(),
});

/** UC-08 — Registar pagamento (multipart: `data` JSON + `proof`). */
export async function registerPayment(
  formData: FormData,
): Promise<ActionResult<{ id: string; status: string; warning: string | null }>> {
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("data") ?? ""));
  } catch {
    return { error: INVALID_INPUT };
  }
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return { error: INVALID_INPUT };
  const proof = readProof(formData);
  if (proof === "invalid") {
    return { error: { ...INVALID_INPUT, fieldErrors: { proof: ["O comprovativo não pode ter mais de 5 MB."] } } };
  }

  const body = new FormData();
  body.set("data", JSON.stringify(parsed.data));
  if (proof) body.set("proof", proof, proof.name);
  const result = await apiSend("POST", "/payments", { form: body }, registerResultSchema);
  if (!result.ok) return { error: toActionError(result.problem) };

  revalidatePath("/payments");
  return {
    data: { id: result.data.payment.id, status: result.data.payment.status, warning: result.data.warning },
  };
}

const confirmSchema = z.object({
  id: z.uuid(),
  paidAt: calendarDate.optional(),
  reference: z.string().trim().max(100).nullable().optional(),
  destinationAccountId: z.uuid().nullable().optional(),
});

/** UC-10 — confirmar (com correcções opcionais de data, referência e conta). */
export async function confirmPayment(
  input: z.input<typeof confirmSchema>,
): Promise<ActionResult<{ receiptNumber: string | null }>> {
  const parsed = confirmSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  const { id, ...corrections } = parsed.data;
  const result = await apiSend("POST", `/payments/${id}/confirm`, { json: corrections }, paymentSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidatePath("/payments");
  return { data: { receiptNumber: result.data.receiptNumber } };
}

const batchSchema = z.object({ ids: z.array(z.uuid()).min(1).max(50) });

/** UC-10 A3 — confirmação em lote. */
export async function confirmPaymentsBatch(
  input: z.input<typeof batchSchema>,
): Promise<ActionResult<BatchConfirmResult>> {
  const parsed = batchSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  const result = await apiSend("POST", "/payments/confirm-batch", { json: parsed.data }, batchConfirmResultSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidatePath("/payments");
  return { data: result.data };
}

const rejectSchema = z.object({
  id: z.uuid(),
  reason: rejectionReasonSchema,
  details: z.string().max(500),
});

/** UC-10 — rejeitar com motivo. */
export async function rejectPayment(input: z.input<typeof rejectSchema>): Promise<ActionResult<{ id: string }>> {
  const parsed = rejectSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  const { id, ...body } = parsed.data;
  const result = await apiSend("POST", `/payments/${id}/reject`, { json: body }, paymentSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidatePath("/payments");
  return { data: { id } };
}

const voidSchema = z.object({
  id: z.uuid(),
  reason: z.string().max(500),
  password: z.string().max(200).optional(),
});

/** UC-11 — anular pagamento confirmado. */
export async function voidPayment(input: z.input<typeof voidSchema>): Promise<ActionResult<{ id: string }>> {
  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  const { id, ...body } = parsed.data;
  const result = await apiSend("POST", `/payments/${id}/void`, { json: body }, paymentSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidatePath("/payments");
  return { data: { id } };
}

/** UC-12 — reenviar a ligação do recibo ao pagador. */
export async function resendReceipt(receiptId: string): Promise<ActionResult<{ ok: true }>> {
  if (!z.uuid().safeParse(receiptId).success) return { error: INVALID_INPUT };
  const result = await apiSend("POST", `/receipts/${receiptId}/resend`, undefined, z.undefined());
  return result.ok ? { data: { ok: true } } : { error: toActionError(result.problem) };
}

const memberHitSchema = z.object({
  id: z.string(),
  memberNumber: z.number().int(),
  fullName: z.string(),
  phone: z.string(),
  status: z.enum(["ACTIVE", "SUSPENDED", "INACTIVE"]),
});
export type MemberHit = z.infer<typeof memberHitSchema>;

/** UC-08 passo 2 — pesquisa de associado (nº, nome ou telefone). */
export async function searchMembersForPayment(term: string): Promise<MemberHit[]> {
  const search = term.trim().slice(0, 100);
  if (search.length < 2) return [];
  try {
    const result = await apiGet("/members", z.object({ items: z.array(memberHitSchema) }), { search, limit: 8 });
    return result.items;
  } catch {
    return [];
  }
}
