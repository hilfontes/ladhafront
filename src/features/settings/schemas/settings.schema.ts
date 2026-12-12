import { z } from "zod";

import { siteContentSchema } from "@/features/site/content";

const updatedSchema = z.object({ at: z.iso.datetime(), by: z.string() }).nullable();

export const periodicityCodeSchema = z.enum(["MONTHLY", "QUARTERLY", "SEMIANNUAL", "ANNUAL"]);
export const methodCodeSchema = z.enum(["BANK_TRANSFER", "BANK_DEPOSIT", "MULTICAIXA_EXPRESS", "POS", "CASH"]);

export const billingConfigSchema = z.object({
  dueDay: z.number().int(),
  maxAdvanceMonths: z.number().int(),
  periodicities: z.array(
    z.object({
      periodicity: periodicityCodeSchema,
      months: z.number().int(),
      active: z.boolean(),
      discountPercent: z.number(),
    }),
  ),
  customMaxMonths: z.number().int(),
  activeMethods: z.array(methodCodeSchema),
  multicaixaExpressNumber: z.string().nullable(),
  paymentInstructions: z.string(),
  chargeJoiningFeeOnReadmission: z.boolean(),
});

const monthlyDueSchema = z.object({ WORKER: z.number(), STUDENT: z.number(), OTHER: z.number() });

export const feeTableSchema = z.object({
  id: z.string(),
  validFrom: z.string().regex(/^\d{4}-\d{2}$/),
  joiningFee: z.number(),
  monthlyDue: monthlyDueSchema,
  createdAt: z.iso.datetime(),
  createdBy: z.string(),
  state: z.enum(["CURRENT", "FUTURE", "PAST"]),
});

export const bankAccountRecordSchema = z.object({
  id: z.string(),
  position: z.number().int(),
  bank: z.string(),
  holder: z.string(),
  iban: z.string(),
  accountNumber: z.string().nullable(),
  active: z.boolean(),
  payments: z.number().int(),
});

/** GET /settings/billing (ECR-08). */
export const billingSettingsSchema = z.object({
  config: billingConfigSchema,
  updated: updatedSchema,
  feeTables: z.array(feeTableSchema),
  bankAccounts: z.array(bankAccountRecordSchema),
  currentMonth: z.string().regex(/^\d{4}-\d{2}$/),
  canEdit: z.boolean(),
});

/** POST /settings/billing/fee-tables/preview (ECR-08a). */
export const feeTableImpactSchema = z.object({
  validFrom: z.string(),
  affectedMembers: z.number().int(),
  openMonths: z.number().int(),
  until: z.string(),
  message: z.string(),
});

/** GET /settings/organization (ECR-33). */
export const organizationSchema = z.object({
  name: z.string(),
  shortName: z.string(),
  nif: z.string().nullable(),
  address: z.string(),
  phones: z.string(),
  fax: z.string().nullable(),
  email: z.string().nullable(),
  documentFooter: z.string(),
  hasLogo: z.boolean(),
  updated: updatedSchema,
});

/** GET /settings/site — textos e menu do site público (UC-19). */
export const siteSettingsSchema = siteContentSchema.extend({ updated: updatedSchema });

/** GET /settings/system (ECR-35). */
export const systemParametersSchema = z.object({
  twoFactorAdmins: z.boolean(),
  twoFactorMembers: z.boolean(),
  segregationOfDuties: z.boolean(),
  inviteValidityHours: z.number().int(),
  ticketReservationHours: z.number().int(),
  autoConfirmFreeTickets: z.boolean(),
  duesRemindersEnabled: z.boolean(),
  duesReminderDaysBefore: z.number().int(),
  sessionTimeoutMinutes: z.number().int(),
  maxProofMb: z.number().int(),
  updated: updatedSchema,
});

const termsVersionSchema = z.object({
  id: z.string(),
  version: z.number().int(),
  title: z.string(),
  content: z.string(),
  publishedAt: z.iso.datetime(),
  publishedBy: z.string(),
});

/** GET /settings/terms (ECR-36). */
export const termsSchema = z.object({ current: termsVersionSchema.nullable(), versions: z.array(termsVersionSchema) });

const codeLabelSchema = z.object({ code: z.string(), label: z.string() });

/** GET /settings/reference (ECR-34). */
export const referenceTablesSchema = z.object({
  provinces: z.array(
    z.object({
      id: z.number().int(),
      name: z.string(),
      municipalities: z.array(z.object({ id: z.number().int(), name: z.string(), members: z.number().int() })),
    }),
  ),
  activityCategories: z.array(codeLabelSchema),
  rejectionReasons: z.array(codeLabelSchema),
  guardianRelationships: z.array(codeLabelSchema),
  countries: z.number().int(),
});

// ─── Administradores (ECR-32) ───────────────────────────────────────────────

export const adminRoleSchema = z.enum(["SUPER_ADMIN", "ADMIN"]);
export const adminStatusSchema = z.enum(["ACTIVE", "BLOCKED", "DISABLED"]);

export const adminUserSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  role: adminRoleSchema,
  status: adminStatusSchema,
  pendingActivation: z.boolean(),
  invitationExpiresAt: z.iso.datetime().nullable(),
  invitedAt: z.iso.datetime(),
  activatedAt: z.iso.datetime().nullable(),
  lastLoginAt: z.iso.datetime().nullable(),
  twoFactorEnabled: z.boolean(),
  member: z.object({ id: z.string(), memberNumber: z.number().int(), fullName: z.string() }).nullable(),
  sessionsRevokedAt: z.iso.datetime().nullable(),
  /** Isenção temporária do 2FA em vigor (ou null). */
  twoFactorExempt: z
    .object({ until: z.iso.datetime(), reason: z.string().nullable(), grantedBy: z.string().nullable() })
    .nullable(),
});

export const adminUsersSchema = z.object({ users: z.array(adminUserSchema), activeSuperAdmins: z.number().int() });

export const adminHistorySchema = z.array(
  z.object({
    id: z.string(),
    occurredAt: z.iso.datetime(),
    action: z.string(),
    actorName: z.string(),
    details: z.record(z.string(), z.unknown()).nullable(),
  }),
);

export type BillingConfig = z.infer<typeof billingConfigSchema>;
export type BillingSettings = z.infer<typeof billingSettingsSchema>;
export type FeeTable = z.infer<typeof feeTableSchema>;
export type BankAccountRecord = z.infer<typeof bankAccountRecordSchema>;
export type FeeTableImpact = z.infer<typeof feeTableImpactSchema>;
export type Organization = z.infer<typeof organizationSchema>;
export type SiteSettings = z.infer<typeof siteSettingsSchema>;
export type SystemParameters = z.infer<typeof systemParametersSchema>;
export type Terms = z.infer<typeof termsSchema>;
export type TermsVersion = z.infer<typeof termsVersionSchema>;
export type ReferenceTables = z.infer<typeof referenceTablesSchema>;
export type AdminRole = z.infer<typeof adminRoleSchema>;
export type AdminStatus = z.infer<typeof adminStatusSchema>;
export type AdminUser = z.infer<typeof adminUserSchema>;
export type AdminUsers = z.infer<typeof adminUsersSchema>;
export type AdminHistory = z.infer<typeof adminHistorySchema>;
export type MethodCode = z.infer<typeof methodCodeSchema>;
export type PeriodicityCode = z.infer<typeof periodicityCodeSchema>;

// ─── Entradas (corpos dos pedidos) ──────────────────────────────────────────

export const feeTableInputSchema = z.object({
  validFrom: z.string().regex(/^\d{4}-\d{2}$/),
  joiningFee: z.number().min(0).max(100_000_000),
  monthlyDue: z.object({
    WORKER: z.number().min(0).max(100_000_000),
    STUDENT: z.number().min(0).max(100_000_000),
    OTHER: z.number().min(0).max(100_000_000),
  }),
});

export const billingConfigInputSchema = billingConfigSchema.extend({
  periodicities: z.array(
    z.object({ periodicity: periodicityCodeSchema, active: z.boolean(), discountPercent: z.number().min(0).max(100) }),
  ),
});

export const bankAccountInputSchema = z.object({
  bank: z.string().max(120),
  holder: z.string().max(200),
  iban: z.string().max(40),
  accountNumber: z.string().max(40).nullable(),
  active: z.boolean(),
});

export const organizationInputSchema = z.object({
  name: z.string().max(200),
  shortName: z.string().max(40),
  nif: z.string().max(40).nullable(),
  address: z.string().max(400),
  phones: z.string().max(150),
  fax: z.string().max(80).nullable(),
  email: z.string().max(254).nullable(),
  documentFooter: z.string().max(400),
});

export const systemParametersInputSchema = systemParametersSchema.omit({ updated: true });

export const adminUserInputSchema = z.object({
  fullName: z.string().max(200),
  email: z.string().max(254),
  phone: z.string().max(30).nullable(),
  role: adminRoleSchema,
  memberId: z.uuid().nullable(),
});

export type FeeTableInput = z.infer<typeof feeTableInputSchema>;
export type BillingConfigInput = z.infer<typeof billingConfigInputSchema>;
export type BankAccountInput = z.infer<typeof bankAccountInputSchema>;
export type OrganizationInput = z.infer<typeof organizationInputSchema>;
export type SystemParametersInput = z.infer<typeof systemParametersInputSchema>;
export type AdminUserInput = z.infer<typeof adminUserInputSchema>;
