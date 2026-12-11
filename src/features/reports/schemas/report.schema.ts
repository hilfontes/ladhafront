import { z } from "zod";

export const REPORT_CODES = ["R-01", "R-02", "R-03", "R-04", "R-05", "R-06", "R-07", "R-08"] as const;
export const reportCodeSchema = z.enum(REPORT_CODES);
export type ReportCode = z.infer<typeof reportCodeSchema>;

const optionSchema = z.object({ id: z.string(), label: z.string() });

/** GET /reports — catálogo e opções dos filtros. */
export const reportCatalogSchema = z.object({
  reports: z.array(
    z.object({ code: reportCodeSchema, title: z.string(), description: z.string(), filters: z.array(z.string()) }),
  ),
  provinces: z.array(optionSchema),
  bankAccounts: z.array(optionSchema),
  activities: z.array(optionSchema),
  years: z.array(z.number().int()),
});

export const reportColumnKindSchema = z.enum(["text", "number", "money", "date", "datetime", "dues"]);
const cellSchema = z.union([z.string(), z.number(), z.null()]);

/** GET /reports/:code — pré-visualização. */
export const reportSchema = z.object({
  code: reportCodeSchema,
  title: z.string(),
  description: z.string(),
  generatedAt: z.iso.datetime(),
  filters: z.array(z.object({ label: z.string(), value: z.string() })),
  summary: z.array(z.object({ label: z.string(), value: cellSchema, kind: reportColumnKindSchema })),
  sections: z.array(
    z.object({
      title: z.string().nullable(),
      columns: z.array(z.object({ key: z.string(), label: z.string(), kind: reportColumnKindSchema })),
      rows: z.array(z.record(z.string(), cellSchema)),
      totals: z.record(z.string(), cellSchema).nullable(),
      rowCount: z.number().int(),
    }),
  ),
  notes: z.array(z.string()),
  truncated: z.boolean(),
});

export type ReportCatalog = z.infer<typeof reportCatalogSchema>;
export type Report = z.infer<typeof reportSchema>;
export type ReportColumnKind = z.infer<typeof reportColumnKindSchema>;
export type ReportCell = z.infer<typeof cellSchema>;

/** Filtros aceites no URL (os mesmos nomes da API). */
export const REPORT_FILTER_KEYS = [
  "search",
  "status",
  "duesStatus",
  "occupation",
  "causeLink",
  "clinicalSeverity",
  "provinceId",
  "admittedFrom",
  "admittedTo",
  "year",
  "memberStatus",
  "minMonths",
  "from",
  "to",
  "type",
  "method",
  "accountId",
  "receiptStatus",
  "activityId",
  "movement",
] as const;
export type ReportFilterKey = (typeof REPORT_FILTER_KEYS)[number];

type SearchParams = Record<string, string | string[] | undefined>;

/** searchParams → query da API, só com chaves conhecidas e valores curtos. */
export function reportQuery(searchParams: SearchParams): Partial<Record<ReportFilterKey, string>> {
  const query: Partial<Record<ReportFilterKey, string>> = {};
  for (const key of REPORT_FILTER_KEYS) {
    const raw = searchParams[key];
    const value = (Array.isArray(raw) ? raw[0] : raw)?.trim();
    if (value && value.length <= 100) query[key] = value;
  }
  return query;
}
