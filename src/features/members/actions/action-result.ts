import type { ApiProblem } from "@/lib/api/client";
import type { DuplicateMatch } from "../schemas/member.schema";

/** Erro devolvido pelas Server Actions (serializável para o cliente). */
export interface ActionError {
  code: string;
  message: string;
  /** Erros por campo, com os nomes dos campos do formulário. */
  fieldErrors: Record<string, string[]>;
  duplicates?: DuplicateMatch[];
  pendingPayments?: number;
}

export type ActionResult<T> = { data: T; error?: never } | { data?: never; error: ActionError };

/** Campos da API → campos do formulário (nomes diferentes só na migração). */
const FIELD_ALIASES: Record<string, string> = {
  memberNumber: "migration.memberNumber",
  "legacy.duesPaidThrough": "migration.duesPaidThrough",
};

export function toActionError(problem: ApiProblem): ActionError {
  const fieldErrors = Object.fromEntries(
    Object.entries(problem.fieldErrors).map(([field, messages]) => [FIELD_ALIASES[field] ?? field, messages]),
  );
  const { duplicates, pendingPayments } = problem.extensions;
  return {
    code: problem.code,
    message: problem.message,
    fieldErrors,
    duplicates: Array.isArray(duplicates) ? (duplicates as DuplicateMatch[]) : undefined,
    pendingPayments: typeof pendingPayments === "number" ? pendingPayments : undefined,
  };
}

export const INVALID_INPUT: ActionError = {
  code: "INVALID_INPUT",
  message: "Os dados enviados não são válidos. Recarregue a página e tente novamente.",
  fieldErrors: {},
};
