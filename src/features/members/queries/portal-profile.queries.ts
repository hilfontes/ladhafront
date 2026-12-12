import "server-only";

import { apiGet } from "@/lib/api/client";
import { getPortalMemberId, portalHeaders } from "@/lib/portal-session";
import { type PortalProfile, portalProfileSchema } from "../schemas/portal-profile.schema";

/** UC-05 — a ficha do associado com sessão no portal. */
export async function getMyProfile(): Promise<PortalProfile> {
  const memberId = await getPortalMemberId();
  if (!memberId) throw new Error("Portal sem sessão");
  return apiGet("/portal/profile", portalProfileSchema, {}, await portalHeaders(memberId));
}
