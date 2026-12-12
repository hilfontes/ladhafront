import "server-only";

import { connection } from "next/server";

import { z } from "zod";

import { apiGet } from "@/lib/api/client";
import { logger } from "@/lib/logger";
import {
  DEFAULT_SITE_CONTENT,
  type PublicActivity,
  publicActivitySchema,
  type SiteContent,
  siteContentSchema,
} from "./content";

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


/**
 * Actividades em destaque com cartaz (próximas e realizadas há menos de 60
 * dias). Sem a API, o carrossel mostra só o destaque.
 */
export async function getCarouselActivities(): Promise<PublicActivity[]> {
  await connection();
  try {
    return await apiGet("/activities/carousel", z.array(publicActivitySchema));
  } catch (err) {
    logger.warn({ err: String(err) }, "Site carousel: no activities (API unavailable)");
    return [];
  }
}
