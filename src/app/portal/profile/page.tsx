import { HeartPulseIcon, IdCardIcon, LockIcon, MapPinIcon, PhoneIcon, UserRoundIcon } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { type ReactNode, Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import {
  CLINICAL_SEVERITIES,
  CLINICAL_SEVERITY_LABEL,
  CONDITION_LABEL,
  GUARDIAN_RELATIONSHIP_LABEL,
  MEMBER_STATUS_LABEL,
  nationalityLabel,
  OCCUPATION_LABEL,
} from "@/features/members/constants";
import { getMyProfile } from "@/features/members/queries/portal-profile.queries";
import type { PortalProfile } from "@/features/members/schemas/portal-profile.schema";
import { getOrganization } from "@/features/settings/queries/settings.queries";
import { FALLBACK_CONTACTS } from "@/features/site/content";
import { formatLongDate, formatMemberNumber } from "@/lib/format";
import { logger } from "@/lib/logger";
import { formatPhone } from "@/lib/phone";
import { getPortalMemberId } from "@/lib/portal-session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "O meu perfil" };

/** UC-05 (ECR-07) — a ficha do associado, só de leitura. */
export default function MyProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <MyProfile />
    </Suspense>
  );
}

async function MyProfile() {
  await connection();
  if (!(await getPortalMemberId())) redirect(ROUTES.portal.signIn);

  let profile: PortalProfile;
  try {
    profile = await getMyProfile();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load portal profile");
    return <SectionError title="Não foi possível carregar o seu perfil." />;
  }
  const phones = await getOrganization()
    .then((o) => o.phones)
    .catch(() => FALLBACK_CONTACTS.phones);

  const p = profile;
  const hasHemophilia = p.conditions.includes("HEMOPHILIA_A") || p.conditions.includes("HEMOPHILIA_B");
  const causeLinks = [
    p.familyHemophilia ? "Familiar de hemofílico" : null,
    p.familySickleCell ? "Familiar de doente com drepanocitose" : null,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">O meu perfil</h1>
          <p className="text-sm text-muted-foreground">
            Nº de associado <span className="font-mono font-semibold text-foreground">{formatMemberNumber(p.memberNumber)}</span>
            {" · "}admitido em {formatLongDate(`${p.admissionDate}T12:00:00Z`)}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-3 py-1 text-xs font-semibold",
            p.status === "ACTIVE" && "bg-success/10 text-success",
            p.status === "SUSPENDED" && "bg-warning/10 text-warning",
            p.status === "INACTIVE" && "bg-muted text-muted-foreground",
          )}
        >
          {MEMBER_STATUS_LABEL[p.status]}
        </span>
      </header>

      <Card
        title="Saúde"
        icon={<HeartPulseIcon className="size-4 text-brand-red" />}
        note={
          <span className="inline-flex items-center gap-1">
            <LockIcon className="size-3" /> Confidencial: só o associado e a LADHA vêem estes dados
          </span>
        }
      >
        {p.conditions.length === 0 && causeLinks.length === 0 ? (
          <Item label="Ligação à causa" value="Amigo da LADHA" />
        ) : (
          <>
            {p.conditions.length > 0 && (
              <Item label="Doença hematológica" value={p.conditions.map((c) => CONDITION_LABEL[c]).join(", ")} />
            )}
            {causeLinks.length > 0 && <Item label="Ligação à causa" value={causeLinks.join(" · ")} />}
          </>
        )}
        {hasHemophilia && <SeverityScale severity={p.clinicalSeverity} />}
      </Card>

      <Card title="Identificação" icon={<IdCardIcon className="size-4 text-brand-blue" />}>
        <Item label="Nome completo" value={p.fullName} />
        <Item label="Data de nascimento" value={formatLongDate(`${p.birthDate}T12:00:00Z`)} />
        <Item label="Nacionalidade" value={nationalityLabel(p.nationality)} />
        <Item label="Nº BI / Passaporte" value={p.idDocumentNumber} mono />
        <Item
          label="Situação profissional"
          value={`${OCCUPATION_LABEL[p.occupation]}${p.occupationOther ? ` — ${p.occupationOther}` : ""}`}
        />
      </Card>

      <Card title="Residência e contactos" icon={<MapPinIcon className="size-4 text-brand-blue" />}>
        <Item label="Morada" value={p.address} />
        <Item label="Província / Município" value={`${p.provinceName} · ${p.municipalityName}`} />
        <Item label="Telefone" value={formatPhone(p.phone)} />
        <Item label="Telefone alternativo" value={formatPhone(p.phoneAlt)} />
        <Item label="Email" value={p.email} />
      </Card>

      {p.guardian && (
        <Card title="Encarregado de educação" icon={<UserRoundIcon className="size-4 text-brand-blue" />}>
          <Item label="Nome" value={`${p.guardian.name} (${GUARDIAN_RELATIONSHIP_LABEL[p.guardian.relationship]})`} />
          <Item label="Telefone" value={formatPhone(p.guardian.phone)} />
          <Item label="Email" value={p.guardian.email} />
        </Card>
      )}

      <p className="flex items-start gap-2 rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
        <PhoneIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>
          Algum dado está errado ou desactualizado? Contacte a LADHA pelo telefone{" "}
          <span className="font-medium whitespace-nowrap text-foreground">{phones}</span> para o corrigir.
        </span>
      </p>
    </div>
  );
}

/** Classificação clínica da hemofilia: Ligeira → Moderada → Grave, com a actual em destaque. */
function SeverityScale({ severity }: { severity: PortalProfile["clinicalSeverity"] }) {
  const order = [...CLINICAL_SEVERITIES].reverse(); // Ligeira, Moderada, Grave
  const tone: Record<string, string> = {
    MILD: "border-brand-blue bg-brand-blue/10 text-brand-blue",
    MODERATE: "border-warning bg-warning/10 text-warning",
    SEVERE: "border-brand-red bg-brand-red/10 text-brand-red",
  };
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-2 border-t pt-3 text-sm">
      <dt className="text-muted-foreground">Classificação clínica</dt>
      <dd className="font-semibold">{severity ? CLINICAL_SEVERITY_LABEL[severity] : "Ainda não indicada"}</dd>
      <dd className="col-span-2 space-y-2">
      <ol className="grid grid-cols-3 gap-2" aria-label="Escala da classificação clínica">
        {order.map((level) => {
          const current = level === severity;
          return (
            <li
              key={level}
              aria-current={current ? "true" : undefined}
              className={cn(
                "rounded-xl border px-2 py-2 text-center text-xs font-semibold transition-colors",
                current ? tone[level] : "border-dashed text-muted-foreground",
              )}
            >
              {CLINICAL_SEVERITY_LABEL[level]}
            </li>
          );
        })}
      </ol>
      {!severity && (
        <p className="text-xs text-muted-foreground">A classificação é indicada pela LADHA na sua ficha.</p>
      )}
      </dd>
    </div>
  );
}

function Card({ title, icon, note, children }: { title: string; icon: ReactNode; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          {icon}
          {title}
        </h2>
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
      </div>
      <dl className="space-y-2.5">{children}</dl>
    </section>
  );
}

function Item({ label, value, mono }: { label: string; value: string | null | undefined; mono?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("break-words", mono ? "font-mono" : "font-medium")}>
        {value || <span className="text-muted-foreground">—</span>}
      </dd>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-4" aria-busy aria-label="A carregar">
      <Skeleton className="h-12 w-2/3 rounded-xl" />
      <Skeleton className="h-40 rounded-2xl" />
      <Skeleton className="h-48 rounded-2xl" />
      <Skeleton className="h-40 rounded-2xl" />
    </div>
  );
}
