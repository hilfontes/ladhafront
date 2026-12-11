import { HistoryIcon } from "lucide-react";
import { connection } from "next/server";

import { SectionError } from "@/components/feedback/SectionError";
import { formatLongDate, formatTime } from "@/lib/format";
import { logger } from "@/lib/logger";
import {
  CLINICAL_SEVERITY_LABEL,
  CONDITION_LABEL,
  INACTIVATION_CAUSE_LABEL,
  MEMBER_STATUS_LABEL,
  OCCUPATION_LABEL,
} from "../constants";
import { getMemberHistory } from "../queries/members.queries";
import type {
  AuditEntry,
  ClinicalSeverity,
  MemberCondition,
  MemberOccupation,
  MemberStatus,
} from "../schemas/member.schema";

const ACTION_LABEL: Record<string, string> = {
  MEMBER_CREATED: "Ficha registada",
  MEMBER_UPDATED: "Ficha editada",
  MEMBER_STATUS_CHANGED: "Estado alterado",
  MEMBER_DUPLICATE_WARNING_IGNORED: "Aviso de duplicado ignorado",
  MEMBER_PHOTO_UPDATED: "Fotografia actualizada",
  MEMBER_PHOTO_REMOVED: "Fotografia removida",
  MEMBER_SIGNED_FORM_UPDATED: "Ficha assinada carregada",
  MEMBER_SIGNED_FORM_REMOVED: "Ficha assinada removida",
  MEMBER_FORM_PRINTED: "Ficha impressa (PDF)",
  MEMBER_PORTAL_INVITED: "Acesso ao portal criado (convite)",
  MEMBER_PORTAL_INVITE_RESENT: "Novo convite de acesso ao portal",
  MEMBER_PORTAL_ACTIVATED: "Acesso ao portal activado",
  MEMBER_PORTAL_PASSWORD_RESET: "Password do portal redefinida",
  MEMBER_PORTAL_REVOKED: "Acesso ao portal revogado",
  MEMBER_PORTAL_LOGIN: "Entrada no portal",
  MEMBER_PORTAL_LOGIN_FAILED: "Tentativa de entrada falhada no portal",
};

const FIELD_LABEL: Record<string, string> = {
  fullName: "Nome",
  birthDate: "Data de nascimento",
  nationality: "Nacionalidade",
  idDocumentNumber: "Nº BI/Passaporte",
  address: "Morada",
  provinceId: "Província",
  municipalityId: "Município",
  phone: "Telefone",
  phoneAlt: "Telefone alternativo",
  email: "Email",
  occupation: "Situação profissional",
  occupationOther: "Situação (especificar)",
  familyHemophilia: "Familiar de hemofílico",
  familyHemophiliaDetails: "Familiar de hemofílico (detalhe)",
  familySickleCell: "Familiar de drepanocitose",
  familySickleCellDetails: "Familiar de drepanocitose (detalhe)",
  conditions: "Doença hematológica",
  clinicalSeverity: "Classificação clínica",
  healthDataConsent: "Consentimento de dados de saúde",
  "guardian.name": "Encarregado",
  "guardian.relationship": "Parentesco do encarregado",
  "guardian.phone": "Telefone do encarregado",
  "guardian.email": "Email do encarregado",
  notes: "Observações internas",
  admissionDate: "Data de admissão",
};

interface FieldChange {
  field: string;
  before: unknown;
  after: unknown;
}

function formatValue(field: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Sim" : "Não";
  if (Array.isArray(value)) {
    return value.length === 0 ? "—" : value.map((v) => CONDITION_LABEL[v as MemberCondition] ?? String(v)).join(", ");
  }
  if (field === "occupation") return OCCUPATION_LABEL[value as MemberOccupation] ?? String(value);
  if (field === "clinicalSeverity") return CLINICAL_SEVERITY_LABEL[value as ClinicalSeverity] ?? String(value);
  return String(value);
}

function describe(entry: AuditEntry): string[] {
  const d = entry.details ?? {};
  switch (entry.action) {
    case "MEMBER_UPDATED":
      return ((d.changes as FieldChange[] | undefined) ?? []).map(
        (c) => `${FIELD_LABEL[c.field] ?? c.field}: ${formatValue(c.field, c.before)} → ${formatValue(c.field, c.after)}`,
      );
    case "MEMBER_STATUS_CHANGED": {
      const cause = d.inactivationCause ? ` (${INACTIVATION_CAUSE_LABEL[d.inactivationCause as keyof typeof INACTIVATION_CAUSE_LABEL]})` : "";
      return [
        `${MEMBER_STATUS_LABEL[d.from as MemberStatus]} → ${MEMBER_STATUS_LABEL[d.to as MemberStatus]}${cause}, com efeito a ${String(d.effectiveDate)}`,
        `Motivo: ${String(d.reason)}`,
      ];
    }
    case "MEMBER_DUPLICATE_WARNING_IGNORED":
      return [`Associados semelhantes: ${((d.duplicates as { memberNumber: number }[] | undefined) ?? []).map((x) => `Nº ${x.memberNumber}`).join(", ")}`];
    case "MEMBER_CREATED":
      return d.migration ? ["Migração de ficha em papel"] : [];
    default:
      return [];
  }
}

/** Separador "Histórico" — auditoria do associado (UC-03 critério 1). */
export async function MemberHistoryTab({ memberId }: { memberId: string }) {
  await connection();
  let entries: AuditEntry[];
  try {
    entries = (await getMemberHistory(memberId)).items;
  } catch (err) {
    logger.error({ err: String(err), memberId }, "Failed to load member history");
    return <SectionError title="Não foi possível carregar o histórico." />;
  }

  if (entries.length === 0) {
    return <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">Sem registos.</p>;
  }

  return (
    <ol className="space-y-3">
      {entries.map((entry) => {
        const lines = describe(entry);
        return (
          <li key={entry.id} className="flex gap-3 rounded-2xl border bg-card p-4 shadow-xs">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <HistoryIcon className="size-4" />
            </span>
            <div className="min-w-0 text-sm">
              <p className="font-semibold">{ACTION_LABEL[entry.action] ?? entry.action}</p>
              <p className="text-xs text-muted-foreground">
                {formatLongDate(entry.occurredAt)}, {formatTime(entry.occurredAt)} · {entry.actorName}
                {entry.ipAddress && ` · IP ${entry.ipAddress}`}
              </p>
              {lines.length > 0 && (
                <ul className="mt-2 space-y-0.5 text-muted-foreground">
                  {lines.map((line, i) => (
                    <li key={i} className="break-words">
                      {line}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
