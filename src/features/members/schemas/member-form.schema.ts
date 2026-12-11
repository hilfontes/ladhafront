import { z } from "zod";

import {
  clinicalSeveritySchema,
  guardianRelationshipSchema,
  memberConditionSchema,
  memberOccupationSchema,
  type MemberDetail,
} from "./member.schema";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = /^\d{4}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ADULT_AGE = 18;
const MAX_AGE = 120;

/** Mesmas regras do PhoneNumber do domínio: angolano (9 dígitos 2/9) ou internacional com +. */
export function isValidPhone(raw: string): boolean {
  const compact = raw.replace(/[\s.\-()]/g, "");
  if (/^(?:\+244|00244)?[29]\d{8}$/.test(compact)) return true;
  if (compact.startsWith("+244") || compact.startsWith("00244")) return false;
  return /^(?:\+|00)[1-9]\d{6,14}$/.test(compact);
}

function normalizePhone(raw: string): string {
  const compact = raw.replace(/[\s.\-()]/g, "");
  const angolan = /^(?:\+244|00244)?([29]\d{8})$/.exec(compact);
  return angolan ? `+244${angolan[1]}` : compact.replace(/^00/, "+");
}

/** Data de hoje no fuso de Luanda (AAAA-MM-DD). */
export function todayInLuanda(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Luanda",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function ageOn(birthDate: string, today: string): number {
  const [by, bm, bd] = birthDate.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age;
}

export function isMinor(birthDate: string): boolean {
  if (!DATE.test(birthDate)) return false;
  const today = todayInLuanda();
  return birthDate < today && ageOn(birthDate, today) < ADULT_AGE;
}

const occupationOrEmpty = z.union([memberOccupationSchema, z.literal("")]);
const relationshipOrEmpty = z.union([guardianRelationshipSchema, z.literal("")]);
const severityOrEmpty = z.union([clinicalSeveritySchema, z.literal("")]);

/** A classificação clínica só existe para doentes hemofílicos (A ou B). */
export function hasHemophilia(conditions: readonly string[]): boolean {
  return conditions.includes("HEMOPHILIA_A") || conditions.includes("HEMOPHILIA_B");
}

/**
 * Ficha de associado (UC-01) no formulário. Espelha as regras do domínio para
 * feedback imediato; o servidor volta a validar tudo.
 */
export const memberFormSchema = z
  .object({
    // A — Identificação
    fullName: z
      .string()
      .trim()
      .min(3, "O nome deve ter entre 3 e 150 caracteres.")
      .max(150, "O nome deve ter entre 3 e 150 caracteres.")
      .regex(/^[^\d]+$/, "O nome não pode conter números."),
    birthDate: z.string().regex(DATE, "Indique a data de nascimento."),
    nationality: z.string().regex(/^[A-Z]{2}$/, "Escolha a nacionalidade."),
    idDocumentNumber: z.string().trim().max(30, "Máximo 30 caracteres."),
    // B — Residência e contactos
    address: z.string().trim().min(1, "Indique a morada.").max(250, "Máximo 250 caracteres."),
    provinceId: z.string().min(1, "Escolha a província."),
    municipalityId: z.string().min(1, "Escolha o município."),
    phone: z.string().refine(isValidPhone, "Telefone inválido: use 9 dígitos (ex.: 923 000 000) ou +código do país."),
    phoneAlt: z.string(),
    email: z.string().trim().max(254),
    // C — Situação profissional
    occupation: occupationOrEmpty,
    occupationOther: z.string().trim().max(100, "Máximo 100 caracteres."),
    // D — Ligação à causa
    familyHemophilia: z.boolean(),
    familyHemophiliaDetails: z.string().trim().max(150, "Máximo 150 caracteres."),
    familySickleCell: z.boolean(),
    familySickleCellDetails: z.string().trim().max(150, "Máximo 150 caracteres."),
    conditions: z.array(memberConditionSchema),
    /** Só para Hemofilia A ou B; "" = não indicada (opcional). */
    clinicalSeverity: severityOrEmpty,
    healthDataConsent: z.boolean(),
    // E — Encarregado de educação
    guardian: z.object({
      name: z.string().trim().max(150),
      relationship: relationshipOrEmpty,
      phone: z.string(),
      email: z.string().trim().max(254),
    }),
    // F — Dados administrativos
    admissionDate: z.string().regex(DATE, "Indique a data de admissão."),
    notes: z.string().trim().max(1000, "Máximo 1000 caracteres."),
    isMigration: z.boolean(),
    migration: z.object({
      memberNumber: z.string().trim(),
      joiningFeePaid: z.boolean(),
      duesPaidThrough: z.string(),
    }),
  })
  .superRefine((v, ctx) => {
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });
    const today = todayInLuanda();

    if (DATE.test(v.birthDate)) {
      if (v.birthDate >= today) issue(["birthDate"], "A data de nascimento tem de ser anterior a hoje.");
      else if (ageOn(v.birthDate, today) > MAX_AGE) issue(["birthDate"], `Idade superior a ${MAX_AGE} anos.`);
    }
    if (DATE.test(v.admissionDate)) {
      if (v.admissionDate > today) issue(["admissionDate"], "A data de admissão não pode ser futura.");
      if (DATE.test(v.birthDate) && v.admissionDate < v.birthDate) {
        issue(["admissionDate"], "A data de admissão não pode ser anterior ao nascimento.");
      }
    }

    if (v.phoneAlt.trim()) {
      if (!isValidPhone(v.phoneAlt)) issue(["phoneAlt"], "Telefone inválido.");
      else if (isValidPhone(v.phone) && normalizePhone(v.phone) === normalizePhone(v.phoneAlt)) {
        issue(["phoneAlt"], "O telefone alternativo tem de ser diferente do principal.");
      }
    }
    if (v.email && !EMAIL.test(v.email)) issue(["email"], "Email inválido.");

    if (!v.occupation) issue(["occupation"], "Escolha a situação profissional.");
    if (v.occupation === "OTHER" && !v.occupationOther) {
      issue(["occupationOther"], "Especifique a situação profissional.");
    }

    if (v.familyHemophilia && !v.familyHemophiliaDetails) {
      issue(["familyHemophiliaDetails"], "Indique o nome do familiar e o grau de parentesco.");
    }
    if (v.familySickleCell && !v.familySickleCellDetails) {
      issue(["familySickleCellDetails"], "Indique o nome do familiar e o grau de parentesco.");
    }
    if (v.conditions.includes("HEMOPHILIA_A") && v.conditions.includes("HEMOPHILIA_B")) {
      issue(["conditions"], "Hemofilia A e Hemofilia B são mutuamente exclusivas.");
    }
    if (v.conditions.length > 0 && !v.healthDataConsent) {
      issue(["healthDataConsent"], "É obrigatório o consentimento para o tratamento de dados de saúde.");
    }

    if (isMinor(v.birthDate)) {
      if (v.guardian.name.length < 3) issue(["guardian", "name"], "Indique o nome do encarregado de educação.");
      if (!v.guardian.relationship) issue(["guardian", "relationship"], "Indique o parentesco.");
      if (!isValidPhone(v.guardian.phone)) issue(["guardian", "phone"], "Telefone inválido.");
      if (v.guardian.email && !EMAIL.test(v.guardian.email)) issue(["guardian", "email"], "Email inválido.");
    }

    if (v.isMigration) {
      const n = v.migration.memberNumber;
      if (n && !/^[1-9]\d{0,8}$/.test(n)) issue(["migration", "memberNumber"], "Indique um número positivo.");
      if (v.migration.duesPaidThrough && !MONTH.test(v.migration.duesPaidThrough)) {
        issue(["migration", "duesPaidThrough"], "Indique o mês (AAAA-MM).");
      }
    }
  });

export type MemberFormValues = z.infer<typeof memberFormSchema>;

export function emptyMemberForm(): MemberFormValues {
  return {
    fullName: "",
    birthDate: "",
    nationality: "AO",
    idDocumentNumber: "",
    address: "",
    provinceId: "",
    municipalityId: "",
    phone: "",
    phoneAlt: "",
    email: "",
    occupation: "",
    occupationOther: "",
    familyHemophilia: false,
    familyHemophiliaDetails: "",
    familySickleCell: false,
    familySickleCellDetails: "",
    conditions: [],
    clinicalSeverity: "",
    healthDataConsent: false,
    guardian: { name: "", relationship: "", phone: "", email: "" },
    admissionDate: todayInLuanda(),
    notes: "",
    isMigration: false,
    migration: { memberNumber: "", joiningFeePaid: false, duesPaidThrough: "" },
  };
}

/** Detalhe do associado → valores do formulário de edição (UC-03). */
export function memberFormFromDetail(m: MemberDetail): MemberFormValues {
  return {
    ...emptyMemberForm(),
    fullName: m.fullName,
    birthDate: m.birthDate,
    nationality: m.nationality,
    idDocumentNumber: m.idDocumentNumber ?? "",
    address: m.address,
    provinceId: String(m.provinceId),
    municipalityId: String(m.municipalityId),
    phone: m.phone,
    phoneAlt: m.phoneAlt ?? "",
    email: m.email ?? "",
    occupation: m.occupation,
    occupationOther: m.occupationOther ?? "",
    familyHemophilia: m.familyHemophilia,
    familyHemophiliaDetails: m.familyHemophiliaDetails ?? "",
    familySickleCell: m.familySickleCell,
    familySickleCellDetails: m.familySickleCellDetails ?? "",
    conditions: m.conditions,
    clinicalSeverity: m.clinicalSeverity ?? "",
    healthDataConsent: m.healthDataConsentAt !== null,
    guardian: m.guardian
      ? {
          name: m.guardian.name,
          relationship: m.guardian.relationship,
          phone: m.guardian.phone,
          email: m.guardian.email ?? "",
        }
      : { name: "", relationship: "", phone: "", email: "" },
    admissionDate: m.admissionDate,
    notes: m.notes ?? "",
  };
}

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

/** Valores do formulário → corpo da API (CreateMemberDto / UpdateMemberDto). */
export function toMemberPayload(v: MemberFormValues, mode: "create" | "edit"): MemberPayload {
  const minor = isMinor(v.birthDate);
  return {
    fullName: v.fullName,
    birthDate: v.birthDate,
    nationality: v.nationality,
    idDocumentNumber: orNull(v.idDocumentNumber),
    address: v.address,
    provinceId: Number(v.provinceId),
    municipalityId: Number(v.municipalityId),
    phone: v.phone,
    phoneAlt: orNull(v.phoneAlt),
    email: orNull(v.email),
    occupation: v.occupation === "" ? "WORKER" : v.occupation,
    occupationOther: v.occupation === "OTHER" ? orNull(v.occupationOther) : null,
    familyHemophilia: v.familyHemophilia,
    familyHemophiliaDetails: v.familyHemophilia ? orNull(v.familyHemophiliaDetails) : null,
    familySickleCell: v.familySickleCell,
    familySickleCellDetails: v.familySickleCell ? orNull(v.familySickleCellDetails) : null,
    conditions: v.conditions,
    clinicalSeverity: hasHemophilia(v.conditions) && v.clinicalSeverity !== "" ? v.clinicalSeverity : null,
    healthDataConsent: v.conditions.length > 0 && v.healthDataConsent,
    guardian:
      minor && v.guardian.relationship
        ? {
            name: v.guardian.name,
            relationship: v.guardian.relationship,
            phone: v.guardian.phone,
            email: orNull(v.guardian.email),
          }
        : null,
    admissionDate: v.admissionDate,
    notes: orNull(v.notes),
    ...(mode === "create" && v.isMigration
      ? {
          migration: {
            memberNumber: v.migration.memberNumber ? Number(v.migration.memberNumber) : undefined,
            joiningFeePaid: v.migration.joiningFeePaid,
            duesPaidThrough: v.migration.duesPaidThrough || null,
          },
        }
      : {}),
  };
}

// ─── Payload (revalidado nas Server Actions — fronteira pública) ───────────

export const memberPayloadSchema = z.object({
  fullName: z.string().max(150),
  birthDate: z.string().regex(DATE),
  nationality: z.string().regex(/^[A-Z]{2}$/),
  idDocumentNumber: z.string().max(30).nullable(),
  address: z.string().max(250),
  provinceId: z.number().int().positive(),
  municipalityId: z.number().int().positive(),
  phone: z.string().max(25),
  phoneAlt: z.string().max(25).nullable(),
  email: z.string().max(254).nullable(),
  occupation: memberOccupationSchema,
  occupationOther: z.string().max(100).nullable(),
  familyHemophilia: z.boolean(),
  familyHemophiliaDetails: z.string().max(150).nullable(),
  familySickleCell: z.boolean(),
  familySickleCellDetails: z.string().max(150).nullable(),
  conditions: z.array(memberConditionSchema),
  clinicalSeverity: clinicalSeveritySchema.nullable(),
  healthDataConsent: z.boolean(),
  guardian: z
    .object({
      name: z.string().max(150),
      relationship: guardianRelationshipSchema,
      phone: z.string().max(25),
      email: z.string().max(254).nullable(),
    })
    .nullable(),
  admissionDate: z.string().regex(DATE),
  notes: z.string().max(1000).nullable(),
  migration: z
    .object({
      memberNumber: z.number().int().positive().optional(),
      joiningFeePaid: z.boolean(),
      duesPaidThrough: z.string().regex(MONTH).nullable(),
    })
    .optional(),
});

export type MemberPayload = z.infer<typeof memberPayloadSchema>;
