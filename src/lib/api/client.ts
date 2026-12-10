import "server-only";

import { cookies, headers as incomingHeaders } from "next/headers";
import { connection } from "next/server";
import { z } from "zod";

import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session-token";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number | null,
    public readonly path: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type QueryValue = string | number | boolean | undefined;

/** Envelope de todas as respostas de sucesso da API (TransformResponseInterceptor). */
const envelopeSchema = z.object({ data: z.unknown() });

const TIMEOUT_MS = 15_000;

function apiUrl(path: string, query: Record<string, QueryValue> = {}): URL {
  const url = new URL(`/api/v1${path}`, env.API_URL);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }
  return url;
}

/** Cabeçalho exigido pelo proxy à frente da API em produção (ver env.API_KEY). */
const API_KEY_HEADER: Record<string, string> = env.API_KEY ? { "x-ladha-api-key": env.API_KEY } : {};

/**
 * Cabeçalhos do pedido em curso: o token da sessão do administrador (UC-A01)
 * e o IP/browser do utilizador para a auditoria (UC-A05). O portal envia o
 * token do associado explicitamente e nunca recebe o do administrador.
 */
async function contextHeaders(path: string, explicit: Record<string, string>): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  try {
    const incoming = await incomingHeaders();
    const ip = incoming.get("x-forwarded-for")?.split(",")[0]?.trim() || incoming.get("x-real-ip");
    if (ip) out["x-ladha-client-ip"] = ip;
    const userAgent = incoming.get("user-agent");
    if (userAgent) out["x-ladha-client-ua"] = userAgent;

    const hasAuth = Object.keys(explicit).some((key) => key.toLowerCase() === "authorization");
    if (!hasAuth && !path.startsWith("/portal")) {
      const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
      if (session?.role === "admin") out.Authorization = `Bearer ${session.apiToken}`;
    }
  } catch {
    // Fora de um pedido HTTP (ex.: pré-renderização): sem contexto.
  }
  return out;
}

/**
 * GET à API NestJS (`/api/v1`), com validação Zod da resposta.
 * Sem cache: os dados têm de estar sempre actualizados (os componentes que o
 * usam ficam dentro de <Suspense>).
 */
export async function apiGet<TSchema extends z.ZodType>(
  path: string,
  schema: TSchema,
  query: Record<string, QueryValue> = {},
  headers: Record<string, string> = {},
): Promise<z.infer<TSchema>> {
  // Só no pedido do utilizador: nunca durante a pré-renderização (build).
  await connection();

  let response: Response;
  try {
    response = await fetch(apiUrl(path, query), {
      headers: { Accept: "application/json", ...(await contextHeaders(path, headers)), ...headers, ...API_KEY_HEADER },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (cause) {
    throw new ApiError(`API indisponível: ${(cause as Error).message}`, null, path);
  }

  if (!response.ok) {
    throw new ApiError(`API respondeu ${response.status}`, response.status, path);
  }
  return parseEnvelope(await response.json(), schema, response.status, path);
}

function parseEnvelope<TSchema extends z.ZodType>(
  body: unknown,
  schema: TSchema,
  status: number,
  path: string,
): z.infer<TSchema> {
  const envelope = envelopeSchema.safeParse(body);
  if (!envelope.success) {
    throw new ApiError(`Resposta sem envelope { data }: ${envelope.error.message}`, status, path);
  }
  const parsed = schema.safeParse(envelope.data.data);
  if (!parsed.success) {
    throw new ApiError(`Resposta inesperada da API: ${parsed.error.message}`, status, path);
  }
  return parsed.data;
}

// ─── Mutações (Server Actions) ────────────────────────────────────────────

/** Problem Details (RFC 7807) da API, já em forma serializável. */
export interface ApiProblem {
  status: number;
  /** Ex.: VALIDATION_FAILED, MEMBER_EMAIL_IN_USE, POSSIBLE_DUPLICATE_MEMBER. */
  code: string;
  message: string;
  /** Erros por campo (`guardian.name`, `email`, …). */
  fieldErrors: Record<string, string[]>;
  /** Outros membros de extensão (ex.: duplicates, pendingPayments). */
  extensions: Record<string, unknown>;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; problem: ApiProblem };

const problemSchema = z
  .object({
    title: z.string().optional(),
    status: z.number().optional(),
    detail: z.string().optional(),
    errors: z.union([z.record(z.string(), z.array(z.string())), z.array(z.string())]).optional(),
  })
  .loose();

const UNAVAILABLE: ApiProblem = {
  status: 503,
  code: "API_UNAVAILABLE",
  message: "Não foi possível contactar o servidor. Tente novamente.",
  fieldErrors: {},
  extensions: {},
};

/**
 * POST/PUT/DELETE à API. Nunca lança para erros de negócio: devolve o
 * Problem Details para o formulário mostrar os erros por campo.
 */
export async function apiSend<TSchema extends z.ZodType>(
  method: "POST" | "PUT" | "DELETE",
  path: string,
  body: { json: unknown } | { form: FormData } | undefined,
  schema: TSchema,
  headers: Record<string, string> = {},
): Promise<ApiResult<z.infer<TSchema>>> {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      method,
      headers: {
        Accept: "application/json",
        ...(body && "json" in body ? { "Content-Type": "application/json" } : {}),
        ...(await contextHeaders(path, headers)),
        ...headers,
        ...API_KEY_HEADER,
      },
      body: body ? ("json" in body ? JSON.stringify(body.json) : body.form) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    logger.error({ err: String(err), path, method }, "API request failed");
    return { ok: false, problem: UNAVAILABLE };
  }

  if (response.status === 204) return { ok: true, data: schema.parse(undefined) };
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) return { ok: false, problem: toProblem(response.status, payload) };
  return { ok: true, data: parseEnvelope(payload, schema, response.status, path) };
}

function toProblem(status: number, payload: unknown): ApiProblem {
  const parsed = problemSchema.safeParse(payload);
  if (!parsed.success) {
    return { ...UNAVAILABLE, status, code: `HTTP_${status}`, message: "Ocorreu um erro inesperado." };
  }
  const { title, detail, errors } = parsed.data;
  const STANDARD = new Set(["type", "title", "status", "detail", "instance", "errors"]);
  const extensions = Object.fromEntries(Object.entries(parsed.data).filter(([key]) => !STANDARD.has(key)));
  const fieldErrors = errors && !Array.isArray(errors) ? errors : {};
  const listErrors = Array.isArray(errors) ? errors : [];
  return {
    status,
    code: title ?? `HTTP_${status}`,
    message: listErrors.length > 0 ? listErrors.join(" ") : (detail ?? "Ocorreu um erro inesperado."),
    fieldErrors,
    extensions,
  };
}

// ─── Ficheiros (proxy para route handlers) ─────────────────────────────────

/**
 * Pedido "cru" à API para reencaminhar ficheiros (PDF, CSV, fotografias) ao
 * browser. A API não é exposta directamente ao browser.
 */
export async function apiProxy(
  path: string,
  query: Record<string, QueryValue> = {},
  requestHeaders: Record<string, string> = {},
): Promise<Response> {
  await connection();
  try {
    const upstream = await fetch(apiUrl(path, query), {
      headers: { ...(await contextHeaders(path, requestHeaders)), ...requestHeaders, ...API_KEY_HEADER },
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
    const headers = new Headers();
    for (const name of ["content-type", "content-disposition", "cache-control"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    if (!headers.has("cache-control")) headers.set("cache-control", "private, no-store");
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (err) {
    logger.error({ err: String(err), path }, "API proxy failed");
    return new Response("Serviço indisponível", { status: 503 });
  }
}
