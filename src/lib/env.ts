import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

/** Variáveis de ambiente validadas no arranque. */
export const env = createEnv({
  server: {
    /** Origem da API NestJS (sem `/api/v1`). */
    API_URL: z.url().default("http://localhost:4000"),
    /**
     * Chave partilhada com o proxy (Caddy) à frente da API em produção,
     * enviada no cabeçalho `x-ladha-api-key`. TODO(UC-A01): remover.
     */
    API_KEY: z.string().min(32).optional(),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    /**
     * Portal do associado em modo de DEMONSTRAÇÃO (sem login): "on"/"off".
     * Por omissão ligado fora de produção. TODO(UC-A01/UC-04): remover.
     */
    PORTAL_DEMO_MODE: z.enum(["on", "off"]).optional(),
  },
  client: {},
  runtimeEnv: {
    API_URL: process.env.API_URL,
    API_KEY: process.env.API_KEY,
    NODE_ENV: process.env.NODE_ENV,
    PORTAL_DEMO_MODE: process.env.PORTAL_DEMO_MODE,
  },
  emptyStringAsUndefined: true,
});
