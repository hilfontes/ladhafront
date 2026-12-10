import "server-only";

import { connection } from "next/server";

import { apiGet } from "@/lib/api/client";
import { logger } from "@/lib/logger";
import { DEFAULT_SITE_CONTENT, type SiteContent, siteContentSchema } from "./content";

/**
 * Textos do site (Configurações → Organização), lidos em cada pedido. Se a API
 * não responder, o site continua no ar com os textos de origem.
 */
export async function getSiteContent(): Promise<SiteContent> {
  // Fora do try: na pré-renderização isto suspende e o React trata-o.
  await connection();
  try {
    return await apiGet("/settings/site", siteContentSchema);
  } catch (err) {
    logger.warn({ err: String(err) }, "Site content: using defaults (API unavailable)");
    return DEFAULT_SITE_CONTENT;
  }
}
