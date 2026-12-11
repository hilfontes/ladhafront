import { FileCheck2Icon, HeartPulseIcon, ShieldCheckIcon } from "lucide-react";
import type { ReactNode } from "react";

import { ROUTES } from "@/constants/routes";
import { formatLongDate, formatMemberNumber } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import {
  CLINICAL_SEVERITY_LABEL,
  CONDITION_LABEL,
  GUARDIAN_RELATIONSHIP_LABEL,
  INACTIVATION_CAUSE_LABEL,
  MEMBER_STATUS_LABEL,
  nationalityLabel,
  OCCUPATION_LABEL,
} from "../constants";
import type { MemberDetail } from "../schemas/member.schema";

const dateLabel = (calendarDate: string) => formatLongDate(`${calendarDate}T12:00:00Z`);

/** Separador "Ficha" — todos os campos do UC-01 (ECR-03). */
export function MemberProfileTab({ member: m }: { member: MemberDetail }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="A · Identificação">
        <Item label="Nº de associado" value={formatMemberNumber(m.memberNumber)} mono />
        <Item label="Nome completo" value={m.fullName} />
        <Item label="Data de nascimento" value={`${dateLabel(m.birthDate)} (${m.age} anos${m.isMinor ? ", menor" : ""})`} />
        <Item label="Nacionalidade" value={nationalityLabel(m.nationality)} />
        <Item label="Nº BI / Passaporte" value={m.idDocumentNumber} mono />
      </Card>

      <Card title="B · Residência e contactos">
        <Item label="Morada" value={m.address} />
        <Item label="Província / Município" value={`${m.provinceName} · ${m.municipalityName}`} />
        <Item label="Telefone principal" value={formatPhone(m.phone)} />
        <Item label="Telefone alternativo" value={formatPhone(m.phoneAlt)} />
        <Item label="Email" value={m.email} />
      </Card>

      <Card title="C · Situação profissional">
        <Item
          label="Situação"
          value={`${OCCUPATION_LABEL[m.occupation]}${m.occupationOther ? ` — ${m.occupationOther}` : ""}`}
        />
      </Card>

      <Card title="D · Ligação à causa" icon={<HeartPulseIcon className="size-4 text-brand-red" />} note="Dados de saúde — confidenciais (RN-09)">
        {m.isFriend ? (
          <Item label="Ligação" value="Amigo da LADHA" />
        ) : (
          <>
            {m.conditions.length > 0 && (
              <Item label="Doença hematológica" value={m.conditions.map((c) => CONDITION_LABEL[c]).join(", ")} />
            )}
            {(m.conditions.includes("HEMOPHILIA_A") || m.conditions.includes("HEMOPHILIA_B")) && (
              <Item
                label="Classificação clínica"
                value={m.clinicalSeverity ? CLINICAL_SEVERITY_LABEL[m.clinicalSeverity] : "Não indicada"}
              />
            )}
            {m.familyHemophilia && <Item label="Familiar de hemofílico" value={m.familyHemophiliaDetails} />}
            {m.familySickleCell && <Item label="Familiar de drepanocitose" value={m.familySickleCellDetails} />}
          </>
        )}
        {m.healthDataConsentAt && (
          <p className="flex items-center gap-1.5 pt-1 text-xs text-success">
            <ShieldCheckIcon className="size-3.5" /> Consentimento registado em {formatLongDate(m.healthDataConsentAt)}
          </p>
        )}
        {m.hasSignedForm && (
          <a
            href={ROUTES.members.signedForm(m.id)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 pt-1 text-sm font-medium text-primary hover:underline"
          >
            <FileCheck2Icon className="size-4" /> Ver ficha assinada
          </a>
        )}
      </Card>

      {m.guardian && (
        <Card title="E · Encarregado de educação">
          <Item label="Nome" value={`${m.guardian.name} (${GUARDIAN_RELATIONSHIP_LABEL[m.guardian.relationship]})`} />
          <Item label="Telefone" value={formatPhone(m.guardian.phone)} />
          <Item label="Email" value={m.guardian.email} />
        </Card>
      )}

      <Card title="F · Dados administrativos">
        <Item label="Data de admissão" value={dateLabel(m.admissionDate)} />
        <Item label="Estado" value={MEMBER_STATUS_LABEL[m.status]} />
        {(m.legacyDuesPaidThrough || m.legacyJoiningFeePaid) && (
          <Item
            label="Migração da ficha em papel"
            value={[
              m.legacyJoiningFeePaid ? "Jóia já paga" : null,
              m.legacyDuesPaidThrough ? `Quotas regularizadas até ${m.legacyDuesPaidThrough}` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          />
        )}
        <Item label="Observações internas" value={m.notes} />
      </Card>

      {m.statusHistory.length > 0 && (
        <Card title="Histórico de estados" className="lg:col-span-2">
          <ol className="space-y-2">
            {m.statusHistory.map((change) => (
              <li key={change.id} className="rounded-xl bg-muted/60 p-3 text-sm">
                <p className="font-medium">
                  {MEMBER_STATUS_LABEL[change.from]} → {MEMBER_STATUS_LABEL[change.to]}
                  {change.inactivationCause && ` (${INACTIVATION_CAUSE_LABEL[change.inactivationCause]})`}
                  <span className="font-normal text-muted-foreground"> · com efeito a {dateLabel(change.effectiveDate)}</span>
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  {change.reason} — {change.changedBy}
                </p>
              </li>
            ))}
          </ol>
        </Card>
      )}
    </div>
  );
}

function Card({
  title,
  icon,
  note,
  className,
  children,
}: {
  title: string;
  icon?: ReactNode;
  note?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`rounded-2xl border bg-card p-5 shadow-xs ${className ?? ""}`}>
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
        {icon}
        {title}
      </h2>
      {note && <p className="-mt-2 mb-3 text-xs text-muted-foreground">{note}</p>}
      <dl className="space-y-2.5">{children}</dl>
    </section>
  );
}

function Item({ label, value, mono }: { label: string; value: string | null | undefined; mono?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={mono ? "font-mono" : "font-medium"}>{value || <span className="text-muted-foreground">—</span>}</dd>
    </div>
  );
}
