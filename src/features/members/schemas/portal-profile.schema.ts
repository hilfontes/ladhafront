import { z } from "zod";

import {
  clinicalSeveritySchema,
  guardianRelationshipSchema,
  memberConditionSchema,
  memberOccupationSchema,
  memberStatusSchema,
} from "./member.schema";

/** GET /portal/profile — UC-05 "O meu perfil" (só leitura, sem notas internas). */
export const portalProfileSchema = z.object({
  memberNumber: z.number().int(),
  fullName: z.string(),
  birthDate: z.string(),
  nationality: z.string(),
  idDocumentNumber: z.string().nullable(),
  address: z.string(),
  provinceName: z.string(),
  municipalityName: z.string(),
  phone: z.string(),
  phoneAlt: z.string().nullable(),
  email: z.string().nullable(),
  occupation: memberOccupationSchema,
  occupationOther: z.string().nullable(),
  familyHemophilia: z.boolean(),
  familySickleCell: z.boolean(),
  conditions: z.array(memberConditionSchema),
  clinicalSeverity: clinicalSeveritySchema.nullable(),
  guardian: z
    .object({
      name: z.string(),
      relationship: guardianRelationshipSchema,
      phone: z.string(),
      email: z.string().nullable(),
    })
    .nullable(),
  /** Data de calendário (AAAA-MM-DD). */
  admissionDate: z.string(),
  status: memberStatusSchema,
});

export type PortalProfile = z.infer<typeof portalProfileSchema>;
