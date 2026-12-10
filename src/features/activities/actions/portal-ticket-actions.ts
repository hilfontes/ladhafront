"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { readProof } from "@/features/payments/actions/proof";
import { paymentMethodSchema, registerResultSchema } from "@/features/payments/schemas/payment.schema";
import { type ActionResult, INVALID_INPUT, toActionError } from "@/lib/actions/action-result";
import { apiSend } from "@/lib/api/client";
import { getPortalMemberId, portalHeaders } from "@/lib/portal-session";
import { ticketQuoteSchema, type TicketQuote } from "../schemas/activity.schema";

const NO_SESSION = {
  code: "NO_SESSION",
  message: "A sessão do portal expirou. Escolha de novo o associado.",
  fieldErrors: {},
};

const selectionSchema = z.object({
  activityId: z.uuid(),
  items: z.array(z.object({ ticketTypeId: z.uuid(), quantity: z.number().int().min(0).max(100) })).max(20),
});

/** UC-15 passo 4 — total calculado no backend. */
export async function quoteMyTickets(input: z.input<typeof selectionSchema>): Promise<ActionResult<TicketQuote>> {
  const memberId = await getPortalMemberId();
  if (!memberId) return { error: NO_SESSION };
  const parsed = selectionSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  const result = await apiSend(
    "POST",
    "/portal/tickets/quote",
    { json: parsed.data },
    ticketQuoteSchema,
    await portalHeaders(memberId),
  );
  return result.ok ? { data: result.data } : { error: toActionError(result.problem) };
}

const reserveSchema = selectionSchema.extend({ expectedTotal: z.number().min(0) });

/** UC-15 passo 5 — "Comprar": reserva os ingressos. */
export async function reserveTickets(
  input: z.input<typeof reserveSchema>,
): Promise<ActionResult<{ paymentId: string; awaitingProof: boolean }>> {
  const memberId = await getPortalMemberId();
  if (!memberId) return { error: NO_SESSION };
  const parsed = reserveSchema.safeParse(input);
  if (!parsed.success) return { error: INVALID_INPUT };
  const result = await apiSend(
    "POST",
    "/portal/tickets/reservations",
    { json: parsed.data },
    registerResultSchema,
    await portalHeaders(memberId),
  );
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidatePath("/portal");
  return { data: { paymentId: result.data.payment.id, awaitingProof: result.data.payment.awaitingProof } };
}

const proofSchema = z.object({
  method: paymentMethodSchema,
  paidAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reference: z.string().trim().max(100),
  notes: z.string().trim().max(500).nullable(),
});

/** UC-15 passo 6 — comprovativo da reserva (multipart: `data` + `proof`). */
export async function submitTicketProof(
  paymentId: string,
  formData: FormData,
): Promise<ActionResult<{ warning: string | null }>> {
  const memberId = await getPortalMemberId();
  if (!memberId) return { error: NO_SESSION };
  if (!z.uuid().safeParse(paymentId).success) return { error: INVALID_INPUT };
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("data") ?? ""));
  } catch {
    return { error: INVALID_INPUT };
  }
  const parsed = proofSchema.safeParse(raw);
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
    `/portal/tickets/${paymentId}/proof`,
    { form: body },
    registerResultSchema,
    await portalHeaders(memberId),
  );
  if (!result.ok) return { error: toActionError(result.problem) };
  revalidatePath("/portal");
  return { data: { warning: result.data.warning } };
}
