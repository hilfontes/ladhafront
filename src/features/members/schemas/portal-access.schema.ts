import { z } from "zod";

/** GET /members/:id/portal-access — UC-04 (ECR-05). */
export const portalAccessSchema = z.object({
  status: z.enum(["NONE", "PENDING", "ACTIVE", "REVOKED"]),
  email: z.string().nullable(),
  inviteBlockedReason: z.string().nullable(),
  invitedAt: z.string().nullable(),
  invitationExpiresAt: z.string().nullable(),
  invitationPending: z.boolean(),
  activatedAt: z.string().nullable(),
  lastLoginAt: z.string().nullable(),
  lockedUntil: z.string().nullable(),
  revokedAt: z.string().nullable(),
  revokeReason: z.string().nullable(),
  invitesToday: z.number().int(),
  maxInvitesPerDay: z.number().int(),
});

export const invitationSchema = z.object({
  access: portalAccessSchema,
  activationUrl: z.string().url(),
  expiresAt: z.string(),
});

export type PortalAccess = z.infer<typeof portalAccessSchema>;
export type Invitation = z.infer<typeof invitationSchema>;
