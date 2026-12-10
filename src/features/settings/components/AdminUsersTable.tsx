"use client";

import {
  BanIcon,
  CheckIcon,
  CopyIcon,
  HistoryIcon,
  KeyRoundIcon,
  LockOpenIcon,
  LogOutIcon,
  MailIcon,
  MessageCircleIcon,
  MonitorSmartphoneIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  SmartphoneIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { CONTROL_CLASS, FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type MemberHit, searchMembersForPayment } from "@/features/payments/actions/payment-actions";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatDateTime, formatMemberNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  type ActiveAdminSession,
  type AdminLink,
  adminUserAction,
  type AdminUserAction,
  endAdminSession,
  loadActiveAdminSessions,
  loadAdminHistory,
  saveAdminUser,
} from "../actions/settings-actions";
import { ADMIN_AUDIT_LABEL, ADMIN_ROLE_LABEL, ADMIN_STATUS_LABEL } from "../constants";
import type { AdminHistory, AdminRole, AdminUser } from "../schemas/settings.schema";
import { useSettingsAction } from "./BillingSettingsForms";

const STATUS_TONE = {
  ACTIVE: "bg-success/10 text-success",
  BLOCKED: "bg-warning/15 text-warning",
  DISABLED: "bg-muted text-muted-foreground",
} as const;

const ACTION_DONE: Record<AdminUserAction, string> = {
  deactivate: "Conta desactivada.",
  reactivate: "Conta reactivada.",
  unlock: "Conta desbloqueada.",
  "force-logout": "Sessões terminadas.",
  "resend-invite": "Novo convite gerado.",
  "reset-password": "Ligação para nova password gerada.",
  "reset-2fa": "2FA reposto: será configurado no próximo login.",
};

type LinkInfo = AdminLink & { name: string; phone: string | null; reset: boolean };

/** UC-19 — ECR-32: lista das contas da administração e acções. */
export function AdminUsersTable({ users, now }: { users: AdminUser[]; now: string }) {
  const [editing, setEditing] = useState<AdminUser | "new" | null>(null);
  const [history, setHistory] = useState<AdminUser | null>(null);
  const [link, setLink] = useState<LinkInfo | null>(null);
  const [showSessions, setShowSessions] = useState(false);
  const { isPending, run } = useSettingsAction();

  const act = (user: AdminUser, action: AdminUserAction) => {
    if (action === "deactivate" && !window.confirm(`Desactivar a conta de ${user.fullName}? As sessões terminam.`)) {
      return;
    }
    if (
      action === "reset-2fa" &&
      !window.confirm(`Repor o 2FA de ${user.fullName}? As sessões terminam e o 2FA é configurado de novo no próximo login.`)
    ) {
      return;
    }
    let reason: string | undefined;
    if (action === "unlock") {
      // UC-A04 2.2 — motivo obrigatório.
      reason = window.prompt(`Motivo do desbloqueio de ${user.fullName} (obrigatório):`)?.trim();
      if (!reason) return;
    }
    run(
      () => adminUserAction(user.id, action, reason),
      (data) => {
        toast.success(ACTION_DONE[action]);
        if (data.activationUrl) setLink({ ...data, name: user.fullName, phone: user.phone, reset: action === "reset-password" });
      },
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <Button variant="outline" className="rounded-full" onClick={() => setShowSessions(true)}>
          <MonitorSmartphoneIcon /> Sessões activas
        </Button>
        <Button className="rounded-full" onClick={() => setEditing("new")}>
          <PlusIcon /> Novo administrador
        </Button>
      </div>
      <div className="overflow-x-auto rounded-2xl border bg-card shadow-xs">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-muted/60 text-left text-xs font-semibold text-muted-foreground">
            <tr>
              <th className="py-3 pr-3 pl-4">Nome</th>
              <th className="py-3 pr-3">Perfil</th>
              <th className="py-3 pr-3">Estado</th>
              <th className="py-3 pr-3">Último acesso</th>
              <th className="py-3 pr-3">2FA</th>
              <th className="py-3 pr-3">Ficha de associado</th>
              <th className="py-3 pr-4 text-right">Acções</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const expired =
                u.pendingActivation && u.invitationExpiresAt !== null && u.invitationExpiresAt < now;
              return (
                <tr key={u.id} className="border-t align-top">
                  <td className="py-3 pr-3 pl-4">
                    <p className="font-medium">{u.fullName}</p>
                    <p className="text-xs text-muted-foreground">
                      {u.email}
                      {u.phone && ` · ${u.phone}`}
                    </p>
                  </td>
                  <td className="py-3 pr-3">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold",
                        u.role === "SUPER_ADMIN" ? "bg-brand-wine/10 text-brand-wine" : "bg-primary/10 text-primary",
                      )}
                    >
                      {ADMIN_ROLE_LABEL[u.role]}
                    </span>
                  </td>
                  <td className="py-3 pr-3">
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", STATUS_TONE[u.status])}>
                      {ADMIN_STATUS_LABEL[u.status]}
                    </span>
                    {u.pendingActivation && (
                      <p className={cn("mt-1 text-xs", expired ? "text-brand-red" : "text-warning")}>
                        {expired ? "Convite expirado" : "Convite pendente"}
                      </p>
                    )}
                  </td>
                  <td className="py-3 pr-3 whitespace-nowrap">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "—"}</td>
                  <td className="py-3 pr-3">{u.twoFactorEnabled ? "Sim" : "Não"}</td>
                  <td className="py-3 pr-3">
                    {u.member ? `Nº ${formatMemberNumber(u.member.memberNumber)} — ${u.member.fullName}` : "—"}
                  </td>
                  <td className="py-3 pr-4 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        disabled={isPending}
                        aria-label={`Acções de ${u.fullName}`}
                        className="inline-flex size-8 items-center justify-center rounded-full hover:bg-muted"
                      >
                        <MoreHorizontalIcon className="size-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52">
                        <DropdownMenuItem onClick={() => setEditing(u)}>
                          <PencilIcon /> Editar
                        </DropdownMenuItem>
                        {u.status === "BLOCKED" && (
                          <DropdownMenuItem onClick={() => act(u, "unlock")}>
                            <LockOpenIcon /> Desbloquear
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => act(u, "force-logout")}>
                          <LogOutIcon /> Forçar logout
                        </DropdownMenuItem>
                        {u.pendingActivation && u.status !== "DISABLED" && (
                          <DropdownMenuItem onClick={() => act(u, "resend-invite")}>
                            <MailIcon /> Novo convite
                          </DropdownMenuItem>
                        )}
                        {!u.pendingActivation && u.status !== "DISABLED" && (
                          <DropdownMenuItem onClick={() => act(u, "reset-password")}>
                            <KeyRoundIcon /> Ligação para nova password
                          </DropdownMenuItem>
                        )}
                        {u.twoFactorEnabled && (
                          <DropdownMenuItem onClick={() => act(u, "reset-2fa")}>
                            <SmartphoneIcon /> Repor 2FA
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => setHistory(u)}>
                          <HistoryIcon /> Histórico
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {u.status === "DISABLED" ? (
                          <DropdownMenuItem onClick={() => act(u, "reactivate")}>
                            <RotateCcwIcon /> Reactivar
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem variant="destructive" onClick={() => act(u, "deactivate")}>
                            <BanIcon /> Desactivar
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {editing && (
        <AdminUserDialog
          user={editing === "new" ? null : editing}
          onClose={(created) => {
            const target = editing === "new" ? null : editing;
            setEditing(null);
            if (created?.activationUrl) setLink({ ...created, name: target?.fullName ?? "o novo administrador", phone: target?.phone ?? null, reset: false });
          }}
        />
      )}
      {history && <HistoryDialog user={history} onClose={() => setHistory(null)} />}
      {link && <LinkDialog link={link} onClose={() => setLink(null)} />}
      {showSessions && <ActiveSessionsDialog onClose={() => setShowSessions(false)} />}
    </div>
  );
}

function AdminUserDialog({ user, onClose }: { user: AdminUser | null; onClose: (link?: AdminLink) => void }) {
  const [form, setForm] = useState({
    fullName: user?.fullName ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    role: (user?.role ?? "ADMIN") as AdminRole,
  });
  const [member, setMember] = useState<{ id: string; label: string } | null>(
    user?.member
      ? { id: user.member.id, label: `Nº ${formatMemberNumber(user.member.memberNumber)} — ${user.member.fullName}` }
      : null,
  );
  const { errors, isPending, run } = useSettingsAction();
  const set = (key: "fullName" | "email" | "phone") => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{user ? "Editar administrador" : "Novo administrador"}</DialogTitle>
          <DialogDescription>
            {user
              ? "Deve existir sempre pelo menos um Super Admin activo."
              : "A pessoa recebe um convite de activação (o envio de emails chega com o UC-18; por agora o convite fica registado)."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField id="adm-name" label="Nome" required error={errors.fullName} className="sm:col-span-2">
            <input id="adm-name" value={form.fullName} onChange={set("fullName")} aria-invalid={errors.fullName ? true : undefined} className={CONTROL_CLASS} />
          </FormField>
          <FormField id="adm-email" label="Email" required error={errors.email}>
            <input id="adm-email" type="email" value={form.email} onChange={set("email")} aria-invalid={errors.email ? true : undefined} className={CONTROL_CLASS} />
          </FormField>
          <FormField id="adm-phone" label="Telefone" error={errors.phone}>
            <input id="adm-phone" inputMode="tel" value={form.phone} onChange={set("phone")} aria-invalid={errors.phone ? true : undefined} className={CONTROL_CLASS} />
          </FormField>
          <FormField id="adm-role" label="Perfil" required error={errors.role}>
            <select
              id="adm-role"
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as AdminRole }))}
              className={CONTROL_CLASS}
            >
              {(Object.keys(ADMIN_ROLE_LABEL) as AdminRole[]).map((r) => (
                <option key={r} value={r}>
                  {ADMIN_ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            id="adm-member"
            label="Ficha de associado (opcional)"
            error={errors.memberId}
            hint="Se a pessoa também é associada (RN-11: não trata os seus próprios pagamentos)."
            className="sm:col-span-2"
          >
            {member ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border bg-muted/40 px-3 py-2 text-sm">
                <span>{member.label}</span>
                <button type="button" aria-label="Remover ligação" onClick={() => setMember(null)} className="rounded-full p-1 hover:bg-muted">
                  <XIcon className="size-4" />
                </button>
              </div>
            ) : (
              <MemberSearch onPick={setMember} />
            )}
          </FormField>
        </div>
        <DialogFooter>
          <Button
            disabled={isPending}
            onClick={() =>
              run(
                () =>
                  saveAdminUser(user?.id ?? null, {
                    fullName: form.fullName,
                    email: form.email,
                    phone: form.phone.trim() || null,
                    role: form.role,
                    memberId: member?.id ?? null,
                  }),
                (link) => {
                  toast.success(user ? "Conta alterada." : "Administrador criado.");
                  onClose(link.activationUrl ? link : undefined);
                },
              )
            }
          >
            {isPending ? "A gravar…" : user ? "Gravar" : "Criar e convidar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MemberSearch({ onPick }: { onPick: (member: { id: string; label: string }) => void }) {
  const [term, setTerm] = useState("");
  const [hits, setHits] = useState<MemberHit[]>([]);
  const debounced = useDebouncedValue(term, 300);

  useEffect(() => {
    let cancelled = false;
    if (debounced.trim().length < 2) return;
    void searchMembersForPayment(debounced).then((result) => {
      if (!cancelled) setHits(result);
    });
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  const visible = term.trim().length >= 2 ? hits : [];
  return (
    <div className="space-y-1">
      <input
        id="adm-member"
        type="search"
        placeholder="Nº, nome ou telefone…"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        className={CONTROL_CLASS}
      />
      {visible.length > 0 && (
        <ul className="max-h-48 overflow-y-auto rounded-xl border bg-card">
          {visible.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => onPick({ id: m.id, label: `Nº ${formatMemberNumber(m.memberNumber)} — ${m.fullName}` })}
                className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
              >
                Nº {formatMemberNumber(m.memberNumber)} — {m.fullName}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function HistoryDialog({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const [entries, setEntries] = useState<AdminHistory | null>(null);
  useEffect(() => {
    void loadAdminHistory(user.id).then(setEntries);
  }, [user.id]);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Histórico — {user.fullName}</DialogTitle>
          <DialogDescription>Acções registadas na auditoria (UC-A05).</DialogDescription>
        </DialogHeader>
        {entries === null ? (
          <p className="text-sm text-muted-foreground">A carregar…</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sem registos.</p>
        ) : (
          <ol className="max-h-80 space-y-2 overflow-y-auto">
            {entries.map((e) => (
              <li key={e.id} className="rounded-xl border p-2.5 text-sm">
                <p className="font-medium">{ADMIN_AUDIT_LABEL[e.action] ?? e.action}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(e.occurredAt)} · {e.actorName}
                </p>
              </li>
            ))}
          </ol>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Ligação de activação / nova password — mostrada uma só vez (sem email, UC-18). */
function LinkDialog({ link, onClose }: { link: LinkInfo; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const url = link.activationUrl ?? "";
  const until = link.activationExpiresAt ? formatDateTime(link.activationExpiresAt) : "";
  const firstName = link.name.split(" ")[0];
  const message = link.reset
    ? `Olá ${firstName}, para definir uma nova password na área de gestão da LADHA abra esta ligação: ${url} (válida até ${until}).`
    : `Olá ${firstName}, foi criada a sua conta na área de gestão da LADHA. Para a activar abra esta ligação: ${url} (válida até ${until}).`;
  const whatsapp = link.phone ? `https://wa.me/${link.phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}` : null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Não foi possível copiar. Seleccione a ligação e copie manualmente.");
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{link.reset ? "Ligação para nova password" : "Ligação de activação"}</DialogTitle>
          <DialogDescription>
            Envie-a a {link.name}. Por segurança <strong>só é mostrada agora</strong>; é válida até {until} e só pode ser
            usada uma vez.
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <input
            readOnly
            value={url}
            onFocus={(event) => event.target.select()}
            aria-label="Ligação"
            className={cn(CONTROL_CLASS, "font-mono text-xs")}
          />
          <Button variant="outline" onClick={copy} className="shrink-0">
            {copied ? <CheckIcon className="text-success" /> : <CopyIcon />} {copied ? "Copiada" : "Copiar"}
          </Button>
        </div>
        <DialogFooter className="gap-2">
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1f8f4e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#187a41]"
            >
              <MessageCircleIcon className="size-4" /> Enviar por WhatsApp
            </a>
          )}
          <Button className="rounded-full" onClick={onClose}>
            Feito
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** UC-A03 4.1 — sessões activas de todos os administradores e fim forçado. */
function ActiveSessionsDialog({ onClose }: { onClose: () => void }) {
  const [sessions, setSessions] = useState<ActiveAdminSession[] | null>(null);
  const { isPending, run } = useSettingsAction();
  const reload = () => void loadActiveAdminSessions().then(setSessions);
  useEffect(reload, []);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Sessões activas</DialogTitle>
          <DialogDescription>Cada administrador tem no máximo uma sessão activa (UC-A03).</DialogDescription>
        </DialogHeader>
        {sessions === null ? (
          <p className="text-sm text-muted-foreground">A carregar…</p>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Não há sessões activas.</p>
        ) : (
          <ul className="max-h-96 space-y-2 overflow-y-auto">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl border p-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">
                    {s.fullName} <span className="text-xs text-muted-foreground">· {s.email}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Desde {formatDateTime(s.startedAt)} · última actividade {formatDateTime(s.lastSeenAt)}
                    {s.ipAddress && ` · IP ${s.ipAddress}`}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() =>
                    run(
                      () => endAdminSession(s.id),
                      () => {
                        toast.success(`Sessão de ${s.fullName} terminada.`);
                        reload();
                      },
                    )
                  }
                >
                  <LogOutIcon /> Terminar
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
