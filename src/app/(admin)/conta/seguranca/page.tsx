import { KeyRoundIcon, MonitorSmartphoneIcon, ShieldCheckIcon } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";

import { SectionError } from "@/components/feedback/SectionError";
import { PageHeader } from "@/components/layout/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { ChangePasswordForm } from "@/features/auth/components/ChangePasswordForm";
import { apiGet } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Segurança e sessões" };

const meSchema = z.object({
  fullName: z.string(),
  email: z.string(),
  role: z.string(),
  twoFactorEnabled: z.boolean(),
  passwordChangedAt: z.string().nullable(),
  idleTimeoutMinutes: z.number(),
  twoFactorExempt: z.object({ until: z.string(), reason: z.string().nullable() }).nullable().optional(),
});

const sessionsSchema = z.array(
  z.object({
    id: z.string(),
    current: z.boolean(),
    startedAt: z.string(),
    lastSeenAt: z.string(),
    endedAt: z.string().nullable(),
    endReason: z.enum(["MANUAL", "TIMEOUT", "SUPERSEDED", "FORCED", "EXPIRED"]).nullable(),
    ipAddress: z.string().nullable(),
    userAgent: z.string().nullable(),
    twoFactor: z.boolean(),
  }),
);

const END_REASON: Record<string, string> = {
  MANUAL: "Saída manual",
  TIMEOUT: "Inactividade",
  SUPERSEDED: "Nova sessão noutro dispositivo",
  FORCED: "Terminada pela administração",
  EXPIRED: "Expirada",
};

/** Resumo legível do User-Agent ("Chrome · Windows"). */
function device(userAgent: string | null): string {
  if (!userAgent) return "—";
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Chrome\//.test(userAgent)
      ? "Chrome"
      : /Firefox\//.test(userAgent)
        ? "Firefox"
        : /Safari\//.test(userAgent)
          ? "Safari"
          : "Browser";
  const os = /Android/.test(userAgent)
    ? "Android"
    : /iPhone|iPad/.test(userAgent)
      ? "iOS"
      : /Windows/.test(userAgent)
        ? "Windows"
        : /Mac OS/.test(userAgent)
          ? "macOS"
          : /Linux/.test(userAgent)
            ? "Linux"
            : "";
  return os ? `${browser} · ${os}` : browser;
}

function duration(start: string, end: string): string {
  const minutes = Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 60_000));
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/** UC-A01/UC-A03 — password, 2FA e histórico das sessões do próprio administrador. */
export default function SecurityPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Segurança e sessões" description="A sua password, a verificação em dois passos e as suas sessões." />
      <Suspense fallback={<Skeleton className="h-24 rounded-2xl" />}>
        <Overview />
      </Suspense>
      <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-xs sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <KeyRoundIcon className="size-5 text-brand-wine" /> Alterar password
        </h2>
        <ChangePasswordForm />
      </section>
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <MonitorSmartphoneIcon className="size-5 text-brand-wine" /> As minhas sessões
        </h2>
        <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
          <Sessions />
        </Suspense>
      </section>
    </div>
  );
}

async function Overview() {
  await connection();
  let me: z.infer<typeof meSchema>;
  try {
    me = await apiGet("/auth/admin/me", meSchema);
  } catch {
    return <SectionError title="Não foi possível carregar os dados da conta." />;
  }
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border bg-card p-4 shadow-xs">
        <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Conta</dt>
        <dd className="mt-1 font-semibold">{me.fullName}</dd>
        <dd className="text-sm text-muted-foreground">{me.email}</dd>
      </div>
      <div className="rounded-2xl border bg-card p-4 shadow-xs">
        <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Verificação em dois passos</dt>
        <dd className="mt-1 flex items-center gap-1.5 font-semibold">
          <ShieldCheckIcon className={me.twoFactorEnabled ? "size-4 text-success" : "size-4 text-muted-foreground"} />
          {me.twoFactorEnabled ? "Activa (aplicação autenticadora)" : "Não configurada"}
        </dd>
        {me.twoFactorExempt ? (
          <dd className="text-sm font-medium text-warning">
            Isenta até {formatDateTime(me.twoFactorExempt.until)}: entra só com a password.
          </dd>
        ) : (
          <dd className="text-sm text-muted-foreground">Telemóvel perdido? Peça a outro administrador para repor o 2FA.</dd>
        )}
      </div>
      <div className="rounded-2xl border bg-card p-4 shadow-xs">
        <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Password</dt>
        <dd className="mt-1 font-semibold">
          {me.passwordChangedAt ? `Alterada em ${formatDateTime(me.passwordChangedAt)}` : "—"}
        </dd>
        <dd className="text-sm text-muted-foreground">A sessão termina após {me.idleTimeoutMinutes} min sem actividade.</dd>
      </div>
    </dl>
  );
}

async function Sessions() {
  await connection();
  let sessions: z.infer<typeof sessionsSchema>;
  try {
    sessions = await apiGet("/auth/admin/sessions", sessionsSchema);
  } catch {
    return <SectionError title="Não foi possível carregar as sessões." />;
  }
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card shadow-xs">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="bg-muted/60 text-left text-xs font-semibold text-muted-foreground">
          <tr>
            <th className="py-3 pr-3 pl-4">Início</th>
            <th className="py-3 pr-3">Fim</th>
            <th className="py-3 pr-3">Duração</th>
            <th className="py-3 pr-3">Dispositivo</th>
            <th className="py-3 pr-3">IP</th>
            <th className="py-3 pr-4">Motivo do fim</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((s) => (
            <tr key={s.id} className="border-t">
              <td className="py-3 pr-3 pl-4 whitespace-nowrap">{formatDateTime(s.startedAt)}</td>
              <td className="py-3 pr-3 whitespace-nowrap">
                {s.current ? (
                  <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">Sessão actual</span>
                ) : s.endedAt ? (
                  formatDateTime(s.endedAt)
                ) : (
                  <span className="text-xs text-muted-foreground">Activa</span>
                )}
              </td>
              <td className="py-3 pr-3 whitespace-nowrap">{duration(s.startedAt, s.endedAt ?? s.lastSeenAt)}</td>
              <td className="py-3 pr-3">{device(s.userAgent)}</td>
              <td className="py-3 pr-3 font-mono text-xs">{s.ipAddress ?? "—"}</td>
              <td className="py-3 pr-4">{s.endReason ? END_REASON[s.endReason] : "—"}</td>
            </tr>
          ))}
          {sessions.length === 0 && (
            <tr>
              <td colSpan={6} className="py-8 text-center text-muted-foreground">
                Sem sessões registadas.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
