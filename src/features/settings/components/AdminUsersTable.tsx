"use client";

import {
  BanIcon,
  HistoryIcon,
  LockOpenIcon,
  LogOutIcon,
  MailIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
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
import { adminUserAction, type AdminUserAction, loadAdminHistory, saveAdminUser } from "../actions/settings-actions";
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
  "resend-invite": "Convite reenviado.",
};

/** UC-19 — ECR-32: lista das contas da administração e acções. */
export function AdminUsersTable({ users, now }: { users: AdminUser[]; now: string }) {
  const [editing, setEditing] = useState<AdminUser | "new" | null>(null);
  const [history, setHistory] = useState<AdminUser | null>(null);
  const { isPending, run } = useSettingsAction();

  const act = (user: AdminUser, action: AdminUserAction) => {
    if (action === "deactivate" && !window.confirm(`Desactivar a conta de ${user.fullName}? As sessões terminam.`)) {
      return;
    }
    run(
      () => adminUserAction(user.id, action),
      () => toast.success(ACTION_DONE[action]),
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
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
                            <MailIcon /> Reenviar convite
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
        <AdminUserDialog user={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      )}
      {history && <HistoryDialog user={history} onClose={() => setHistory(null)} />}
    </div>
  );
}

function AdminUserDialog({ user, onClose }: { user: AdminUser | null; onClose: () => void }) {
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
                () => {
                  toast.success(user ? "Conta alterada." : "Administrador criado — convite registado.");
                  onClose();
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
