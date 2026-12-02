"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { readProof } from "@/features/payments/actions/proof";
import { paymentMethodSchema, paymentSchema, registerResultSchema } from "@/features/payments/schemas/payment.schema";
import { type ActionResult, INVALID_INPUT, toActionError } from "@/lib/actions/action-result";
import { apiGet, apiSend } from "@/lib/api/client";
import {
  activityDetailSchema,
  activityInputSchema,
  activitySaveResultSchema,
  cancelResultSchema,
  externalBuyerSchema,
  ticketQuoteSchema,
  type ExternalBuyer,
  type TicketQuote,
} from "../schemas/activity.schema";

const calendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const MAX_POSTER_BYTES = 5 * 1024 * 1024;

function revalidate(): void {
  revalidatePath("/activities");
  revalidatePath("/payments");
  revalidatePath("/dashboard");
  revalidatePath("/portal");
}

const createSchema = activityInputSchema.extend({ publish: z.boolean(), notifyMembers: z.boolean() });

/** UC-13 — "Guardar rascunho" / "Publicar". */
export async function createActivity(input: z.input<typeof createSchema>): Promise<ActionResult<{ id: string }>> {
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  const result = await apiSend("POST", "/activities", { json: parsed.data }, activityDetailSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidate();
  return { data: { id: result.data.id } };
}

/** UC-13 — editar (regras por estado). Devolve o aviso de notificação dos compradores. */
export async function updateActivity(
  id: string,
  input: z.input<typeof activityInputSchema>,
): Promise<ActionResult<{ warning: string | null }>> {
  const parsed = activityInputSchema.safeParse(input);
  if (!z.uuid().safeParse(id).success || !parsed.success) return { error: INVALID_INPUT };
  const result = await apiSend("PUT", `/activities/${id}`, { json: parsed.data }, activitySaveResultSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidate();
  return { data: { warning: result.data.warning } };
}

type SimpleCommand = "publish" | "close-sales" | "reopen-sales" | "duplicate";

async function command(
  id: string,
  action: SimpleCommand,
  body: Record<string, unknown> = {},
): Promise<ActionResult<{ id: string }>> {
  if (!z.uuid().safeParse(id).success) return { error: INVALID_INPUT };
  const result = await apiSend("POST", `/activities/${id}/${action}`, { json: body }, activityDetailSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidate();
  return { data: { id: result.data.id } };
}

export async function publishActivity(id: string, notifyMembers: boolean) {
  return command(id, "publish", { notifyMembers });
}

export async function closeActivitySales(id: string) {
  return command(id, "close-sales");
}

export async function reopenActivitySales(id: string) {
  return command(id, "reopen-sales");
}

/** UC-13 critério 4 — devolve o id do rascunho novo. */
export async function duplicateActivity(id: string) {
  return command(id, "duplicate");
}

export async function deleteActivity(id: string): Promise<ActionResult<{ ok: true }>> {
  if (!z.uuid().safeParse(id).success) return { error: INVALID_INPUT };
  const result = await apiSend("DELETE", `/activities/${id}`, undefined, z.undefined());
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidate();
  return { data: { ok: true } };
}

/** Cartaz (JPG/PNG até 5 MB): `poster` no FormData; sem ficheiro = remover. */
export async function changeActivityPoster(id: string, formData: FormData): Promise<ActionResult<{ ok: true }>> {
  if (!z.uuid().safeParse(id).success) return { error: INVALID_INPUT };
  const poster = formData.get("poster");
  let result;
  if (poster instanceof File && poster.size > 0) {
    if (poster.size > MAX_POSTER_BYTES) {
      return { error: { ...INVALID_INPUT, fieldErrors: { poster: ["O cartaz não pode ter mais de 5 MB."] } } };
    }
    const body = new FormData();
    body.set("poster", poster, poster.name);
    result = await apiSend("POST", `/activities/${id}/poster`, { form: body }, activityDetailSchema);
  } else {
    result = await apiSend("DELETE", `/activities/${id}/poster`, undefined, activityDetailSchema);
  }
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidate();
  return { data: { ok: true } };
}

const cancelSchema = z.object({ reason: z.string().max(600), password: z.string().max(200).optional() });

/** UC-16 — cancelar a actividade. */
export async function cancelActivity(
  id: string,
  input: z.input<typeof cancelSchema>,
): Promise<ActionResult<{ rejected: number; toRefund: number }>> {
  const parsed = cancelSchema.safeParse(input);
  if (!z.uuid().safeParse(id).success || !parsed.success) return { error: INVALID_INPUT };
  const result = await apiSend("POST", `/activities/${id}/cancel`, { json: parsed.data }, cancelResultSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidate();
  return { data: { rejected: result.data.rejected, toRefund: result.data.toRefund } };
}

// ─── UC-14 — Vender ingressos ────────────────────────────────────────────

const itemsSchema = z.array(z.object({ ticketTypeId: z.uuid(), quantity: z.number().int().min(0).max(100) })).max(20);

const quoteSchema = z.object({
  activityId: z.uuid(),
  items: itemsSchema,
  memberId: z.uuid().nullable(),
  doorSale: z.boolean(),
});

export async function quoteTickets(input: z.input<typeof quoteSchema>): Promise<ActionResult<TicketQuote>> {
  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  const result = await apiSend("POST", "/tickets/quote", { json: parsed.data }, ticketQuoteSchema);
  return result.ok ? { data: result.data } : { error: toActionError(result.problem) };
}

const sellSchema = quoteSchema.extend({
  buyer: z
    .object({ name: z.string().max(150), phone: z.string().max(30), email: z.string().max(254).nullable() })
    .nullable(),
  method: paymentMethodSchema.nullable(),
  paidAt: calendarDate.nullable(),
  reference: z.string().trim().max(100).nullable(),
  destinationAccountId: z.uuid().nullable(),
  notes: z.string().trim().max(500).nullable(),
  expectedTotal: z.number().min(0),
  confirmNow: z.boolean(),
});

/** UC-14 — registar a venda (multipart: `data` JSON + `proof`). */
export async function sellTickets(
  formData: FormData,
): Promise<ActionResult<{ id: string; status: string; warning: string | null }>> {
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("data") ?? ""));
  } catch {
    return { error: INVALID_INPUT };
  }
  const parsed = sellSchema.safeParse(raw);
  if (!parsed.success) return { error: INVALID_INPUT };
  const proof = readProof(formData);
  if (proof === "invalid") {
    return { error: { ...INVALID_INPUT, fieldErrors: { proof: ["O comprovativo não pode ter mais de 5 MB."] } } };
  }
  const body = new FormData();
  body.set("data", JSON.stringify(parsed.data));
  if (proof) body.set("proof", proof, proof.name);
  const result = await apiSend("POST", "/tickets/sales", { form: body }, registerResultSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidate();
  return {
    data: { id: result.data.payment.id, status: result.data.payment.status, warning: result.data.warning },
  };
}

/** UC-14 A1 — compradores externos já registados com este telefone. */
export async function findExternalBuyers(phone: string): Promise<ExternalBuyer[]> {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 3) return [];
  try {
    return await apiGet("/tickets/buyers", z.array(externalBuyerSchema), { phone: digits.slice(0, 20) });
  } catch {
    return [];
  }
}

// ─── UC-16 — Reembolsos ─────────────────────────────────────────────────

const refundSchema = z.object({
  method: paymentMethodSchema,
  date: calendarDate,
  reference: z.string().trim().max(100).nullable(),
  reason: z.string().trim().max(600).nullable(),
});

/** UC-16 — registar reembolso (multipart: `data` + `proof` opcional). */
export async function refundPayment(id: string, formData: FormData): Promise<ActionResult<{ id: string }>> {
  if (!z.uuid().safeParse(id).success) return { error: INVALID_INPUT };
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("data") ?? ""));
  } catch {
    return { error: INVALID_INPUT };
  }
  const parsed = refundSchema.safeParse(raw);
  if (!parsed.success) return { error: INVALID_INPUT };
  const proof = readProof(formData);
  if (proof === "invalid") {
    return { error: { ...INVALID_INPUT, fieldErrors: { proof: ["O comprovativo não pode ter mais de 5 MB."] } } };
  }
  const body = new FormData();
  body.set("data", JSON.stringify(parsed.data));
  if (proof) body.set("proof", proof, proof.name);
  const result = await apiSend("POST", `/payments/${id}/refund`, { form: body }, paymentSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidate();
  return { data: { id } };
}

/** UC-16 — converter em donativo (com a concordância do comprador). */
export async function convertToDonation(id: string, note: string): Promise<ActionResult<{ id: string }>> {
  if (!z.uuid().safeParse(id).success || note.length > 600) return { error: INVALID_INPUT };
  const result = await apiSend("POST", `/payments/${id}/donation`, { json: { note } }, paymentSchema);
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidate();
  return { data: { id } };
}
