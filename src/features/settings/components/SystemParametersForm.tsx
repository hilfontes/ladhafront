"use client";

import { ShieldAlertIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";

import { CONTROL_CLASS, FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import { updateSystemParameters } from "../actions/settings-actions";
import type { SystemParameters, SystemParametersInput } from "../schemas/settings.schema";
import { useSettingsAction } from "./BillingSettingsForms";
import { Toggle } from "./settings-ui";

type BoolKey = {
  [K in keyof SystemParametersInput]: SystemParametersInput[K] extends boolean ? K : never;
}[keyof SystemParametersInput];
type NumKey = Exclude<keyof SystemParametersInput, BoolKey>;

const SECURITY = <span className="ml-1 inline-flex items-center gap-0.5 rounded-full bg-brand-red/10 px-1.5 text-[10px] font-bold text-brand-red uppercase">
  <ShieldAlertIcon className="size-3" /> Segurança
</span>;

/** UC-19 — ECR-35 parâmetros do sistema. */
export function SystemParametersForm({ parameters }: { parameters: SystemParameters }) {
  const initial: SystemParametersInput = {
    twoFactorAdmins: parameters.twoFactorAdmins,
    twoFactorMembers: parameters.twoFactorMembers,
    segregationOfDuties: parameters.segregationOfDuties,
    inviteValidityHours: parameters.inviteValidityHours,
    ticketReservationHours: parameters.ticketReservationHours,
    autoConfirmFreeTickets: parameters.autoConfirmFreeTickets,
    duesRemindersEnabled: parameters.duesRemindersEnabled,
    duesReminderDaysBefore: parameters.duesReminderDaysBefore,
    sessionTimeoutMinutes: parameters.sessionTimeoutMinutes,
    maxProofMb: parameters.maxProofMb,
  };
  const [bools, setBools] = useState(initial);
  const [numbers, setNumbers] = useState<Record<NumKey, string>>({
    inviteValidityHours: String(initial.inviteValidityHours),
    ticketReservationHours: String(initial.ticketReservationHours),
    duesReminderDaysBefore: String(initial.duesReminderDaysBefore),
    sessionTimeoutMinutes: String(initial.sessionTimeoutMinutes),
    maxProofMb: String(initial.maxProofMb),
  });
  const { errors, isPending, run } = useSettingsAction();

  const toggle = (key: BoolKey, label: ReactNode, hint?: string) => (
    <Toggle
      id={`sys-${key}`}
      label={label}
      hint={errors[key] ?? hint}
      checked={bools[key]}
      onChange={(value) => setBools((b) => ({ ...b, [key]: value }))}
    />
  );
  const number = (key: NumKey, label: ReactNode, hint: string) => (
    <FormField id={`sys-${key}`} label={label} hint={hint} error={errors[key]}>
      <input
        id={`sys-${key}`}
        type="number"
        inputMode="numeric"
        value={numbers[key]}
        onChange={(e) => setNumbers((n) => ({ ...n, [key]: e.target.value }))}
        aria-invalid={errors[key] ? true : undefined}
        className={CONTROL_CLASS}
      />
    </FormField>
  );

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = Object.fromEntries(
          Object.entries(numbers).map(([k, v]) => [k, v.trim() === "" ? NaN : Number(v)]),
        ) as Record<NumKey, number>;
        run(
          () => updateSystemParameters({ ...bools, ...parsed }),
          () => toast.success("Parâmetros gravados."),
        );
      }}
    >
      <Group title="Segurança" description="Alterações auditadas como configurações de segurança (UC-A05). Só têm efeito com o login (UC-A01).">
        {toggle("twoFactorAdmins", <>2FA obrigatório para Administradores {SECURITY}</>, "Por omissão: sim (Q-01).")}
        {toggle("twoFactorMembers", <>2FA obrigatório para Associados {SECURITY}</>, "Por omissão: não (Q-01).")}
        {toggle(
          "segregationOfDuties",
          <>Segregação de funções nos pagamentos (RN-12) {SECURITY}</>,
          "Quem confirma tem de ser diferente de quem registou; desliga o \"Registar e confirmar\". Aplica-se já.",
        )}
        <div className="max-w-xs">
          {number("sessionTimeoutMinutes", <>Timeout de sessão (minutos) {SECURITY}</>, "5 a 480. Por omissão 30 (UC-A03).")}
        </div>
      </Group>
      <Group title="Convites e reservas">
        <div className="grid gap-4 sm:grid-cols-2">
          {number("inviteValidityHours", "Validade do convite de activação (horas)", "1 a 720. Por omissão 72.")}
          {number("ticketReservationHours", "Prazo de reserva de ingressos (horas)", "1 a 720. Por omissão 48. Aplica-se às novas reservas.")}
        </div>
        {toggle("autoConfirmFreeTickets", "Confirmar automaticamente ingressos gratuitos", "Por omissão: não (tudo é confirmado pela administração).")}
      </Group>
      <Group title="Lembretes de quotas" description="Os envios chegam com as notificações (UC-18).">
        {toggle("duesRemindersEnabled", "Lembretes de quotas activos")}
        <div className="max-w-xs">
          {number("duesReminderDaysBefore", "Dias antes do vencimento", "0 a 30. Por omissão 3.")}
        </div>
      </Group>
      <Group title="Comprovativos">
        <div className="max-w-xs">
          {number("maxProofMb", "Tamanho máximo do comprovativo (MB)", "1 a 20. Por omissão 5. Aplica-se já.")}
        </div>
      </Group>
      <div className="flex justify-end">
        <Button type="submit" className="h-10 rounded-full px-5" disabled={isPending}>
          {isPending ? "A gravar…" : "Gravar parâmetros"}
        </Button>
      </div>
    </form>
  );
}

function Group({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3 rounded-2xl border bg-card p-5 shadow-xs">
      <legend className="px-1 font-semibold">{title}</legend>
      {description && <p className="-mt-1 text-sm text-muted-foreground">{description}</p>}
      {children}
    </fieldset>
  );
}
