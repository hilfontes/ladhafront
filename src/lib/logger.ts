import "server-only";

type LogContext = Record<string, unknown>;

/**
 * Logger estruturado mínimo (JSON numa linha) para o servidor. Pode ser
 * trocado por pino sem alterar os pontos de chamada.
 */
export const logger = {
  error(context: LogContext, message: string): void {
    console.error(JSON.stringify({ level: "error", time: new Date().toISOString(), message, ...context }));
  },
  info(context: LogContext, message: string): void {
    console.info(JSON.stringify({ level: "info", time: new Date().toISOString(), message, ...context }));
  },
  warn(context: LogContext, message: string): void {
    console.warn(JSON.stringify({ level: "warn", time: new Date().toISOString(), message, ...context }));
  },
};
