import type { ApiProblem } from "@/lib/api/client";

/** Erro devolvido pelas Server Actions (serializável para o cliente). */
export interface ActionError {
  code: string;
  message: string;
  /** Erros por campo (nomes dos campos da API). */
  fieldErrors: Record<string, string[]>;
  extensions?: Record<string, unknown>;
}

export type ActionResult<T> = { data: T; error?: never } | { data?: never; error: ActionError };

export function toActionError(problem: ApiProblem): ActionError {
  return {
    code: problem.code,
    message: problem.message,
    fieldErrors: problem.fieldErrors,
    extensions: problem.extensions,
  };
}

export const INVALID_INPUT: ActionError = {
  code: "INVALID_INPUT",
  message: "Os dados enviados não são válidos. Recarregue a página e tente novamente.",
  fieldErrors: {},
};

/** Primeiro erro de cada campo (para mostrar debaixo do controlo). */
export function firstErrors(error: ActionError): Record<string, string> {
  return Object.fromEntries(Object.entries(error.fieldErrors).map(([field, messages]) => [field, messages[0]]));
}
