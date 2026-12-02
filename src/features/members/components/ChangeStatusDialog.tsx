"use client";

import { RefreshCwIcon, TriangleAlertIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { changeMemberStatus } from "../actions/member-lifecycle";
import { INACTIVATION_CAUSE_LABEL, MEMBER_STATUS_ACTION, MEMBER_STATUS_LABEL } from "../constants";
import { todayInLuanda } from "../schemas/member-form.schema";
import type { InactivationCause, MemberDetail, MemberStatus } from "../schemas/member.schema";

const EFFECTS: Record<MemberStatus, string> = {
  SUSPENDED:
    "Deixam de ser geradas quotas a partir do mês seguinte à data de efeito. As quotas já em aberto mantêm-se.",
  ACTIVE: "As quotas voltam a ser geradas a partir do mês de reactivação (sem quotas para o período parado).",
  INACTIVE: "Deixam de ser geradas quotas. As quotas em aberto mantêm-se como dívida.",
};

/** UC-03 — modal "Alterar estado" (ECR-04a). */
export function ChangeStatusDialog({ member }: { member: MemberDetail }) {
  const transitions = member.permissions.allowedStatusTransitions;
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<MemberStatus>(transitions[0]);
  const [effectiveDate, setEffectiveDate] = useState(todayInLuanda());
  const [reason, setReason] = useState("");
  const [cause, setCause] = useState<InactivationCause | "">("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const blockedByPayments = target === "INACTIVE" && member.pendingPayments > 0;

  const submit = () => {
    const local: Record<string, string> = {};
    if (reason.trim().length < 10) local.reason = "Indique o motivo (mínimo 10 caracteres).";
    if (target === "INACTIVE" && !cause) local.inactivationCause = "Indique a causa da inactivação.";
    setErrors(local);
    if (Object.keys(local).length > 0) return;

    startTransition(async () => {
      const result = await changeMemberStatus({
        id: member.id,
        status: target,
        effectiveDate,
        reason,
        inactivationCause: target === "INACTIVE" && cause ? cause : undefined,
      });
      if (result.error) {
        const fieldErrors = Object.fromEntries(
          Object.entries(result.error.fieldErrors).map(([field, messages]) => [field, messages[0]]),
        );
        setErrors(fieldErrors);
        if (Object.keys(fieldErrors).length === 0) toast.error(result.error.message);
        return;
      }
      toast.success(`Estado alterado para «${MEMBER_STATUS_LABEL[target]}».`);
      setOpen(false);
      setReason("");
      setCause("");
      router.refresh();
    });
  };

  if (transitions.length === 0) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" className="h-9 rounded-full px-4">
            <RefreshCwIcon /> Alterar estado
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Alterar estado</DialogTitle>
          <DialogDescription>
            Estado actual: <strong>{MEMBER_STATUS_LABEL[member.status]}</strong>. A alteração fica registada no histórico.
          </DialogDescription>
        </DialogHeader>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Novo estado</legend>
          <div className="flex flex-wrap gap-2">
            {transitions.map((status) => (
              <label
                key={status}
                className="flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium has-checked:border-primary has-checked:bg-primary/5"
              >
                <input
                  type="radio"
                  name="target"
                  checked={target === status}
                  onChange={() => setTarget(status)}
                  className="accent-primary"
                />
                {MEMBER_STATUS_ACTION[status]}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{EFFECTS[target]}</p>
        </fieldset>

        {blockedByPayments && (
          <p role="alert" className="flex gap-2 rounded-xl border border-warning/30 bg-warning/5 p-3 text-sm">
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" />
            Existem {member.pendingPayments} pagamento(s) por confirmar. Confirme ou rejeite antes de inactivar.
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField id="status-effective" label="Data de efeito" required error={errors.effectiveDate}>
            <input
              id="status-effective"
              type="date"
              value={effectiveDate}
              max={todayInLuanda()}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className={CONTROL_CLASS}
            />
          </FormField>
          {target === "INACTIVE" && (
            <FormField id="status-cause" label="Causa" required error={errors.inactivationCause}>
              <select
                id="status-cause"
                value={cause}
                onChange={(e) => setCause(e.target.value as InactivationCause | "")}
                className={CONTROL_CLASS}
              >
                <option value="">Escolha…</option>
                {(Object.keys(INACTIVATION_CAUSE_LABEL) as InactivationCause[]).map((value) => (
                  <option key={value} value={value}>
                    {INACTIVATION_CAUSE_LABEL[value]}
                  </option>
                ))}
              </select>
            </FormField>
          )}
          <FormField id="status-reason" label="Motivo" required error={errors.reason ?? errors.status} className="sm:col-span-2">
            <textarea
              id="status-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              maxLength={500}
              aria-invalid={errors.reason ? true : undefined}
              className={cn(CONTROL_CLASS, "h-auto py-2")}
            />
          </FormField>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={isPending || blockedByPayments}>
            {isPending ? "A guardar…" : MEMBER_STATUS_ACTION[target]}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
