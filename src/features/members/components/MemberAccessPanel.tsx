"use client";

import {
  BanIcon,
  CheckIcon,
  CopyIcon,
  KeyRoundIcon,
  LoaderCircleIcon,
  LockIcon,
  MailIcon,
  MessageCircleIcon,
  SendIcon,
} from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { CONTROL_CLASS } from "@/components/forms/FormField";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { inviteMemberToPortal, revokeMemberPortalAccess } from "../actions/portal-access";
import type { Invitation, PortalAccess } from "../schemas/portal-access.schema";

interface MemberAccessPanelProps {
  memberId: string;
  memberName: string;
  memberPhone: string;
  initial: PortalAccess;
}

const STATUS: Record<PortalAccess["status"], { label: string; className: string }> = {
  NONE: { label: "Sem acesso", className: "bg-muted text-muted-foreground" },
  PENDING: { label: "Convite pendente", className: "bg-warning/15 text-foreground" },
  ACTIVE: { label: "Activo", className: "bg-success/15 text-success" },
  REVOKED: { label: "Revogado", className: "bg-destructive/10 text-destructive" },
};

export function MemberAccessPanel({ memberId, memberName, memberPhone, initial }: MemberAccessPanelProps) {
  const [access, setAccess] = useState(initial);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [revoking, setRevoking] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const invite = () =>
    startTransition(async () => {
      setError(null);
      const result = await inviteMemberToPortal(memberId);
      if (result.error) return setError(result.error.message);
      setAccess(result.data.access);
      setInvitation(result.data);
      toast.success("Ligação de activação gerada.");
    });

  const revoke = () =>
    startTransition(async () => {
      setError(null);
      const result = await revokeMemberPortalAccess(memberId, reason);
      if (result.error) return setError(result.error.fieldErrors.reason?.[0] ?? result.error.message);
      setAccess(result.data);
      setInvitation(null);
      setRevoking(false);
      setReason("");
      toast.success("Acesso ao portal revogado.");
    });

  const status = STATUS[access.status];
  const inviteLabel =
    access.status === "ACTIVE"
      ? "Gerar ligação para nova password"
      : access.status === "PENDING"
        ? "Gerar novo convite"
        : "Criar acesso ao portal";

  return (
    <div className="space-y-5">
      <section className="space-y-5 rounded-2xl border bg-card p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <KeyRoundIcon className="size-5 text-brand-wine" /> Acesso ao portal do associado
            </h2>
            <p className="text-sm text-muted-foreground">
              Com acesso, o associado consulta as quotas, os pagamentos e os recibos, submete pagamentos e compra ingressos.
            </p>
          </div>
          <span className={cn("rounded-full px-3 py-1 text-sm font-semibold", status.className)}>{status.label}</span>
        </div>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <Item label="Email de acesso" icon={<MailIcon className="size-4" />}>
            {access.email ?? <span className="text-muted-foreground">Sem email na ficha</span>}
          </Item>
          {access.status === "PENDING" && access.invitationExpiresAt && (
            <Item label="Convite válido até">
              {access.invitationPending ? formatDateTime(access.invitationExpiresAt) : <span className="text-destructive">Expirado</span>}
            </Item>
          )}
          {access.activatedAt && <Item label="Activado em">{formatDateTime(access.activatedAt)}</Item>}
          {access.status === "ACTIVE" && (
            <Item label="Último acesso">{access.lastLoginAt ? formatDateTime(access.lastLoginAt) : "Ainda não entrou"}</Item>
          )}
          {access.status === "REVOKED" && access.revokedAt && (
            <Item label="Revogado em">
              {formatDateTime(access.revokedAt)}
              {access.revokeReason && <span className="block text-muted-foreground">Motivo: {access.revokeReason}</span>}
            </Item>
          )}
          {access.lockedUntil && (
            <Item label="Bloqueio temporário" icon={<LockIcon className="size-4" />}>
              Até {formatDateTime(access.lockedUntil)} (várias tentativas falhadas)
            </Item>
          )}
        </dl>

        {error && (
          <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 border-t pt-4">
          <button
            type="button"
            onClick={invite}
            disabled={pending || Boolean(access.inviteBlockedReason)}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-60"
          >
            {pending && !revoking ? <LoaderCircleIcon className="size-4 animate-spin" /> : <SendIcon className="size-4" />}
            {inviteLabel}
          </button>
          {(access.status === "ACTIVE" || access.status === "PENDING") && !revoking && (
            <button
              type="button"
              onClick={() => setRevoking(true)}
              disabled={pending}
              className="inline-flex items-center gap-2 rounded-full border border-destructive/40 px-4 py-2 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/5"
            >
              <BanIcon className="size-4" /> Revogar acesso
            </button>
          )}
          {access.inviteBlockedReason ? (
            <p className="text-sm text-muted-foreground">{access.inviteBlockedReason}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Convites hoje: {access.invitesToday} de {access.maxInvitesPerDay}
            </p>
          )}
        </div>

        {revoking && (
          <div className="space-y-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Motivo da revogação</span>
              <input
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={300}
                placeholder="Ex.: pedido do associado"
                className={CONTROL_CLASS}
              />
            </label>
            <p className="text-xs text-muted-foreground">
              As sessões abertas terminam de imediato. O associado mantém o estado na ficha.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={revoke}
                disabled={pending || reason.trim().length < 3}
                className="inline-flex items-center gap-2 rounded-full bg-destructive px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {pending && <LoaderCircleIcon className="size-4 animate-spin" />} Confirmar revogação
              </button>
              <button type="button" onClick={() => setRevoking(false)} className="rounded-full border px-4 py-2 text-sm font-semibold hover:bg-muted">
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>

      {invitation && (
        <InvitationLink invitation={invitation} memberName={memberName} memberPhone={memberPhone} isReset={access.status === "ACTIVE"} />
      )}
    </div>
  );
}

function Item({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-muted/50 px-3 py-2.5">
      <dt className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {icon}
        {label}
      </dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  );
}

function InvitationLink({
  invitation,
  memberName,
  memberPhone,
  isReset,
}: {
  invitation: Invitation;
  memberName: string;
  memberPhone: string;
  isReset: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const firstName = memberName.split(" ")[0];
  const message = isReset
    ? `Olá ${firstName}, para definir uma nova password no portal do associado da LADHA abra esta ligação: ${invitation.activationUrl} (válida até ${formatDateTime(invitation.expiresAt)}).`
    : `Olá ${firstName}, a LADHA criou o seu acesso ao portal do associado. Para definir a sua password abra esta ligação: ${invitation.activationUrl} (válida até ${formatDateTime(invitation.expiresAt)}).`;
  const whatsappUrl = `https://wa.me/${memberPhone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(invitation.activationUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Não foi possível copiar. Seleccione a ligação e copie manualmente.");
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border-2 border-brand-wine/30 bg-brand-wine/5 p-5 sm:p-6" aria-live="polite">
      <div className="space-y-1">
        <h3 className="font-bold">Ligação de activação</h3>
        <p className="text-sm text-muted-foreground">
          Envie esta ligação ao associado. Por segurança <strong>só é mostrada agora</strong>; é válida até{" "}
          {formatDateTime(invitation.expiresAt)} e só pode ser usada uma vez.
        </p>
      </div>
      <div className="flex gap-2">
        <input readOnly value={invitation.activationUrl} onFocus={(event) => event.target.select()} aria-label="Ligação de activação" className={cn(CONTROL_CLASS, "font-mono text-xs")} />
        <button
          type="button"
          onClick={copy}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border bg-card px-3 text-sm font-semibold hover:bg-muted"
        >
          {copied ? <CheckIcon className="size-4 text-success" /> : <CopyIcon className="size-4" />}
          {copied ? "Copiada" : "Copiar"}
        </button>
      </div>
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 rounded-full bg-[#1f8f4e] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#187a41]"
      >
        <MessageCircleIcon className="size-4" /> Enviar por WhatsApp
      </a>
    </section>
  );
}
