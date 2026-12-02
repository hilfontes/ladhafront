"use server";

import { z } from "zod";

import { type ActionResult, INVALID_INPUT, toActionError } from "@/lib/actions/action-result";
import { ApiError, apiGet } from "@/lib/api/client";
import { cancellationImpactSchema, type CancellationImpact } from "../schemas/activity.schema";

/** UC-16 passo 2 — impacto do cancelamento, carregado ao abrir o ECR-25. */
export async function loadCancellationImpact(id: string): Promise<ActionResult<CancellationImpact>> {
  if (!z.uuid().safeParse(id).success) return { error: INVALID_INPUT };
  try {
    const impact = await apiGet(`/activities/${id}/cancellation-impact`, cancellationImpactSchema);
    return { data: impact };
  } catch (err) {
    const status = err instanceof ApiError ? (err.status ?? 503) : 503;
    return {
      error: toActionError({
        status,
        code: `HTTP_${status}`,
        message: "Não foi possível calcular o impacto do cancelamento.",
        fieldErrors: {},
        extensions: {},
      }),
    };
  }
}
