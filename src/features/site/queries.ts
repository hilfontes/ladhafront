import "server-only";

import { apiGet } from "@/lib/api/client";
import { logger } from "@/lib/logger";
import { DEFAULT_SITE_CONTENT, type SiteContent, siteContentSchema } from "./content";

/**
 * Textos do site (Configurações → Organização). Se a API não responder, o site
 * continua no ar com os textos de origem.
 */
export async function getSiteContent(): Promise<SiteContent> {
  try {
    return await apiGet("/settings/site", siteContentSchema);
  } catch (err) {
    logger.warn({ err: String(err) }, "Site content: using defaults (API unavailable)");
    return DEFAULT_SITE_CONTENT;
  }
}
