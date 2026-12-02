import { apiProxy } from "@/lib/api/client";

/** Logótipo carregado para os documentos (UC-19); 404 enquanto for o de origem. */
export async function GET() {
  return apiProxy("/settings/organization/logo");
}
