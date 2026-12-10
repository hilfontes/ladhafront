import "server-only";

import { apiGet } from "@/lib/api/client";
import {
  adminUsersSchema,
  billingSettingsSchema,
  organizationSchema,
  referenceTablesSchema,
  siteSettingsSchema,
  systemParametersSchema,
  termsSchema,
  type AdminUsers,
  type BillingSettings,
  type Organization,
  type ReferenceTables,
  type SiteSettings,
  type SystemParameters,
  type Terms,
} from "../schemas/settings.schema";

export function getBillingSettings(): Promise<BillingSettings> {
  return apiGet("/settings/billing", billingSettingsSchema);
}

export function getOrganization(): Promise<Organization> {
  return apiGet("/settings/organization", organizationSchema);
}

export function getSiteSettings(): Promise<SiteSettings> {
  return apiGet("/settings/site", siteSettingsSchema);
}

export function getSystemParameters(): Promise<SystemParameters> {
  return apiGet("/settings/system", systemParametersSchema);
}

export function getTerms(): Promise<Terms> {
  return apiGet("/settings/terms", termsSchema);
}

export function getReferenceTables(): Promise<ReferenceTables> {
  return apiGet("/settings/reference", referenceTablesSchema);
}

export function getAdminUsers(): Promise<AdminUsers> {
  return apiGet("/admin-users", adminUsersSchema);
}
