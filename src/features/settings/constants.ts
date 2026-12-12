import type { AdminRole, AdminStatus, MethodCode, PeriodicityCode } from "./schemas/settings.schema";

export const OCCUPATION_FEE_LABEL = { WORKER: "Trabalhador", STUDENT: "Estudante", OTHER: "Outro" } as const;

export const PERIODICITY_LABEL: Record<PeriodicityCode, string> = {
  MONTHLY: "Mensal",
  QUARTERLY: "Trimestral",
  SEMIANNUAL: "Semestral",
  ANNUAL: "Anual",
};

export const METHOD_LABEL: Record<MethodCode, string> = {
  BANK_TRANSFER: "Transferência bancária",
  BANK_DEPOSIT: "Depósito bancário",
  MULTICAIXA_EXPRESS: "Multicaixa Express",
  POS: "TPA",
  CASH: "Numerário",
};

export const ADMIN_ROLE_LABEL: Record<AdminRole, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Administrador",
};

export const ADMIN_STATUS_LABEL: Record<AdminStatus, string> = {
  ACTIVE: "Activo",
  BLOCKED: "Bloqueado",
  DISABLED: "Desactivado",
};

/** Acções da auditoria das contas (histórico). */
export const ADMIN_AUDIT_LABEL: Record<string, string> = {
  ADMIN_USER_CREATED: "Conta criada (convite enviado)",
  ADMIN_USER_UPDATED: "Dados alterados",
  ADMIN_USER_ROLE_CHANGED: "Perfil alterado",
  ADMIN_USER_DEACTIVATED: "Conta desactivada",
  ADMIN_USER_REACTIVATED: "Conta reactivada",
  ADMIN_USER_UNLOCKED: "Conta desbloqueada",
  ADMIN_USER_SESSIONS_REVOKED: "Sessões terminadas (logout forçado)",
  ADMIN_USER_INVITE_RESENT: "Convite reenviado",
  ADMIN_2FA_EXEMPTION_GRANTED: "Isenção temporária do 2FA concedida",
  ADMIN_2FA_EXEMPTION_REVOKED: "Isenção do 2FA terminada",
};

/** Duração máxima de uma isenção temporária do 2FA (igual à API). */
export const MAX_TWO_FACTOR_EXEMPTION_DAYS = 90;

/** "2027-01" → "01/2027" */
export function monthYear(value: string): string {
  const [year, month] = value.split("-");
  return `${month}/${year}`;
}

/** "AO06000000000000000000001" → "AO06 0000 0000 0000 0000 0000 1" */
export function formatIban(iban: string): string {
  return iban.replace(/\s+/g, "").replace(/(.{4})/g, "$1 ").trim();
}
