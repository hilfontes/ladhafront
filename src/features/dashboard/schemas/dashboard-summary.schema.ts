import { z } from "zod";

/** Contrato de GET /api/v1/dashboard/summary (UC-17). */
export const dashboardSummarySchema = z.object({
  members: z.object({
    active: z.number().int().nonnegative(),
    newThisMonth: z.number().int().nonnegative(),
    upToDate: z.number().int().nonnegative(),
    inArrears: z.number().int().nonnegative(),
    upToDateRate: z.number().min(0).max(1),
  }),
  /** Activos com Hemofilia A ou B, por classificação clínica. */
  hemophilia: z.object({
    total: z.number().int().nonnegative(),
    severe: z.number().int().nonnegative(),
    moderate: z.number().int().nonnegative(),
    mild: z.number().int().nonnegative(),
    notIndicated: z.number().int().nonnegative(),
  }),
  pendingPayments: z.object({
    count: z.number().int().nonnegative(),
    total: z.number(),
  }),
  confirmedRevenue: z.object({
    current: z.number(),
    previous: z.number(),
  }),
  generatedAt: z.iso.datetime(),
});

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
