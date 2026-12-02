import "server-only";

import { z } from "zod";

import { apiGet } from "@/lib/api/client";
import { activitySchema, type Activity } from "../schemas/activity.schema";

/** Actividades para o carrossel (próximas + realizadas recentemente). */
export async function getFeaturedActivities(limit = 6): Promise<Activity[]> {
  return apiGet("/activities/featured", z.array(activitySchema), { limit });
}
