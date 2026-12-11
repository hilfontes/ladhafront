import { z } from "zod";

export const memberStatusSchema = z.enum(["ACTIVE", "SUSPENDED", "INACTIVE"]);
export const memberOccupationSchema = z.enum(["WORKER", "STUDENT", "OTHER"]);
export const memberConditionSchema = z.enum(["HEMOPHILIA_A", "HEMOPHILIA_B", "SICKLE_CELL", "VON_WILLEBRAND"]);
/** Classificação clínica do doente hemofílico (dado de saúde, RN-09). */
export const clinicalSeveritySchema = z.enum(["SEVERE", "MODERATE", "MILD"]);
export const guardianRelationshipSchema = z.enum(["FATHER", "MOTHER", "TUTOR", "OTHER"]);
export const inactivationCauseSchema = z.enum(["WITHDRAWAL", "DEATH", "EXCLUSION", "OTHER"]);
export const memberCauseLinkSchema = z.enum([
  "HEMOPHILIA_A",
  "HEMOPHILIA_B",
  "SICKLE_CELL",
  "VON_WILLEBRAND",
  "FAMILY_HEMOPHILIA",
  "FAMILY_SICKLE_CELL",
  "FRIEND",
]);
export const memberDuesStatusSchema = z.enum(["UP_TO_DATE", "IN_ARREARS", "JOINING_FEE_DUE"]);

const calendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const memberDuesSchema = z.object({
  overdueMonths: z.number().int().nonnegative(),
  /** Meses em pagamentos por confirmar (não são dívida). */
  pendingMonths: z.number().int().nonnegative(),
  joiningFee: z.enum(["PAID", "PENDING", "DUE"]),
  joiningFeePaid: z.boolean(),
  joiningFeeOverdue: z.boolean(),
  isUpToDate: z.boolean(),
  paidThrough: z.string().nullable(),
});

/** Contrato de MemberListItemDto (GET /api/v1/members). */
export const memberListItemSchema = z.object({
  id: z.uuid(),
  memberNumber: z.number().int(),
  fullName: z.string(),
  phone: z.string(),
  email: z.string().nullable(),
  status: memberStatusSchema,
  occupation: memberOccupationSchema,
  provinceName: z.string(),
  municipalityName: z.string(),
  admissionDate: calendarDate,
  hasPhoto: z.boolean(),
  dues: memberDuesSchema,
  lastConfirmedPaymentAt: z.iso.datetime().nullable(),
});

export const paginatedMembersSchema = z.object({
  items: z.array(memberListItemSchema),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
  totalPages: z.number().int(),
});

export const memberStatusChangeSchema = z.object({
  id: z.string(),
  from: memberStatusSchema,
  to: memberStatusSchema,
  effectiveDate: calendarDate,
  reason: z.string(),
  inactivationCause: inactivationCauseSchema.nullable(),
  changedBy: z.string(),
  createdAt: z.iso.datetime(),
});

/** Contrato de MemberDetailDto (GET /api/v1/members/:id). */
export const memberDetailSchema = memberListItemSchema.extend({
  birthDate: calendarDate,
  age: z.number().int(),
  isMinor: z.boolean(),
  nationality: z.string().length(2),
  idDocumentNumber: z.string().nullable(),
  address: z.string(),
  provinceId: z.number().int(),
  municipalityId: z.number().int(),
  phoneAlt: z.string().nullable(),
  occupationOther: z.string().nullable(),
  familyHemophilia: z.boolean(),
  familyHemophiliaDetails: z.string().nullable(),
  familySickleCell: z.boolean(),
  familySickleCellDetails: z.string().nullable(),
  conditions: z.array(memberConditionSchema),
  clinicalSeverity: clinicalSeveritySchema.nullable(),
  isFriend: z.boolean(),
  healthDataConsentAt: z.iso.datetime().nullable(),
  guardian: z
    .object({
      name: z.string(),
      relationship: guardianRelationshipSchema,
      phone: z.string(),
      email: z.string().nullable(),
    })
    .nullable(),
  notes: z.string().nullable(),
  hasSignedForm: z.boolean(),
  legacyJoiningFeePaid: z.boolean(),
  legacyDuesPaidThrough: z.string().nullable(),
  statusHistory: z.array(memberStatusChangeSchema),
  pendingPayments: z.number().int(),
  permissions: z.object({
    canDelete: z.boolean(),
    canEditAdmissionDate: z.boolean(),
    allowedStatusTransitions: z.array(memberStatusSchema),
  }),
  createdAt: z.iso.datetime(),
});

export const duplicateMatchSchema = z.object({
  id: z.uuid(),
  memberNumber: z.number().int(),
  fullName: z.string(),
  birthDate: calendarDate,
  status: memberStatusSchema,
});

export const auditEntrySchema = z.object({
  id: z.string(),
  occurredAt: z.iso.datetime(),
  action: z.string(),
  actorName: z.string(),
  ipAddress: z.string().nullable(),
  details: z.record(z.string(), z.unknown()).nullable(),
});

export const paginatedAuditEntriesSchema = z.object({
  items: z.array(auditEntrySchema),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
  totalPages: z.number().int(),
});

export const provinceSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  municipalities: z.array(z.object({ id: z.number().int(), name: z.string() })),
});

export type MemberStatus = z.infer<typeof memberStatusSchema>;
export type MemberOccupation = z.infer<typeof memberOccupationSchema>;
export type MemberCondition = z.infer<typeof memberConditionSchema>;
export type ClinicalSeverity = z.infer<typeof clinicalSeveritySchema>;
export type GuardianRelationship = z.infer<typeof guardianRelationshipSchema>;
export type InactivationCause = z.infer<typeof inactivationCauseSchema>;
export type MemberCauseLink = z.infer<typeof memberCauseLinkSchema>;
export type MemberDuesStatus = z.infer<typeof memberDuesStatusSchema>;
export type MemberDues = z.infer<typeof memberDuesSchema>;
export type MemberListItem = z.infer<typeof memberListItemSchema>;
export type PaginatedMembers = z.infer<typeof paginatedMembersSchema>;
export type MemberDetail = z.infer<typeof memberDetailSchema>;
export type MemberStatusChange = z.infer<typeof memberStatusChangeSchema>;
export type DuplicateMatch = z.infer<typeof duplicateMatchSchema>;
export type AuditEntry = z.infer<typeof auditEntrySchema>;
export type PaginatedAuditEntries = z.infer<typeof paginatedAuditEntriesSchema>;
export type Province = z.infer<typeof provinceSchema>;
