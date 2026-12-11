import { z } from "zod";

import {
  clinicalSeveritySchema,
  memberCauseLinkSchema,
  memberDuesStatusSchema,
  memberOccupationSchema,
  memberStatusSchema,
} from "./member.schema";

const optionalId = z.coerce.number().int().positive().optional().catch(undefined);
const optionalDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined);

/**
 * Filtros da lista (UC-02) vindos do URL. Valores inválidos são ignorados em
 * vez de partirem a página.
 */
export const memberFiltersSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  status: memberStatusSchema.optional().catch(undefined),
  dues: memberDuesStatusSchema.optional().catch(undefined),
  occupation: memberOccupationSchema.optional().catch(undefined),
  cause: memberCauseLinkSchema.optional().catch(undefined),
  severity: clinicalSeveritySchema.optional().catch(undefined),
  province: optionalId,
  municipality: optionalId,
  from: optionalDate,
  to: optionalDate,
  page: z.coerce.number().int().positive().optional().catch(undefined),
});

export type MemberFilters = z.infer<typeof memberFiltersSchema>;

type RawSearchParams = Record<string, string | string[] | undefined>;

export function parseMemberFilters(searchParams: RawSearchParams): MemberFilters {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const entries = Object.fromEntries(
    Object.entries(searchParams).map(([key, value]) => [key, first(value) || undefined]),
  );
  return memberFiltersSchema.parse(entries);
}

/** Filtros do URL → query da API (nomes do backend). */
export function toApiQuery(filters: MemberFilters): Record<string, string | number | undefined> {
  return {
    search: filters.q,
    status: filters.status,
    duesStatus: filters.dues,
    occupation: filters.occupation,
    causeLink: filters.cause,
    clinicalSeverity: filters.severity,
    provinceId: filters.province,
    municipalityId: filters.municipality,
    admittedFrom: filters.from,
    admittedTo: filters.to,
  };
}
