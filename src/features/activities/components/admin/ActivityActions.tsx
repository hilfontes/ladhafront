"use client";

import {
  BanIcon,
  CopyIcon,
  DoorOpenIcon,
  LockIcon,
  PencilIcon,
  SendIcon,
  TicketIcon,
  Trash2Icon,
  UnlockIcon,
} from "lucide-react";
import Link from "next/link";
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
import { ROUTES } from "@/constants/routes";
import { type ActionResult, firstErrors } from "@/lib/actions/action-result";
import { formatKz } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  cancelActivity,
  closeActivitySales,
  deleteActivity,
  duplicateActivity,
  publishActivity,
  reopenActivitySales,
} from "../../actions/activity-actions";
import { loadCancellationImpact } from "../../actions/admin-extra-actions";
import type { ActivityDetail, CancellationImpact } from "../../schemas/activity.schema";

const LINK_BUTTON =
  "inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors hover:bg-muted";
const MIN_CANCEL_REASON = 10;

/** ECR-19 — acções da actividade, conforme as permissões calculadas pela API. */
export function ActivityActions({ activity }: { activity: ActivityDetail }) {
  const { permissions: p } = activity;
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const run = (action: () => Promise<ActionResult<{ id: string }>>, success: string, goTo?: (id: string) => string) =>
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        toast.error(result.error.message);
        return;
      }
      toast.success(success);
      if (goTo) router.push(goTo(result.data.id));
      else router.refresh();
    });

  return (
    <div className="flex flex-wrap gap-2">
      {p.canSell && (
        <Link href={ROUTES.activities.sell(activity.id)} className={cn(LINK_BUTTON, "border-transparent bg-primary text-primary-foreground hover:bg-primary/85")}>
          <TicketIcon className="size-4" /> Vender ingressos
        </Link>
      )}
      {p.canDoorSell && (
        <Link href={ROUTES.activities.sell(activity.id, true)} className={LINK_BUTTON} title="Vendas encerradas: venda à porta (Super Admin)">
          <DoorOpenIcon className="size-4" /> Venda à porta
        </Link>
      )}
      {p.canEdit && (
        <Link href={ROUTES.activities.edit(activity.id)} className={LINK_BUTTON}>
          <PencilIcon className="size-4" /> Editar
        </Link>
      )}
      {p.canPublish && <PublishDialog activityId={activity.id} />}
      {p.canCloseSales && (
        <Button
          variant="outline"
          className="h-9 rounded-full px-4"
          disabled={isPending}
          onClick={() => {
            if (window.confirm("Encerrar as vendas agora? Pode reabri-las enquanto a actividade não começar.")) {
              run(() => closeActivitySales(activity.id), "Vendas encerradas.");
            }
          }}
        >
          <LockIcon /> Encerrar vendas
        </Button>
      )}
      {p.canReopenSales && (
        <Button
          variant="outline"
          className="h-9 rounded-full px-4"
          disabled={isPending}
          onClick={() => run(() => reopenActivitySales(activity.id), "Vendas reabertas até ao início da actividade.")}
        >
          <UnlockIcon /> Reabrir vendas
        </Button>
      )}
      <Button
        variant="outline"
        className="h-9 rounded-full px-4"
        disabled={isPending}
        onClick={() => run(() => duplicateActivity(activity.id), "Rascunho criado a partir desta actividade.", ROUTES.activities.edit)}
      >
        <CopyIcon /> Duplicar
      </Button>
      {p.canDelete && <DeleteDialog activityId={activity.id} title={activity.title} />}
      {p.canCancel && <CancelActivityDialog activity={activity} />}
    </div>
  );
}

function PublishDialog({ activityId }: { activityId: string }) {
  const [open, setOpen] = useState(false);
  const [notify, setNotify] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const submit = () =>
    startTransition(async () => {
      const result = await publishActivity(activityId, notify);
      if (result.error) {
        const fields = Object.values(firstErrors(result.error));
        toast.error(fields.length > 0 ? `Não é possível publicar: ${fields.join(" ")}` : result.error.message, {
          duration: 10_000,
        });
        return;
      }
      toast.success("Actividade publicada.");
      setOpen(false);
      router.refresh();
    });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="h-9 rounded-full px-4">
            <SendIcon /> Publicar
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Publicar actividade</DialogTitle>
          <DialogDescription>
            Fica visível no portal e as vendas abrem no início das vendas (por omissão, agora) até ao início da actividade.
          </DialogDescription>
        </DialogHeader>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="mt-0.5 size-4 accent-primary" />
          <span>
            Notificar os associados activos com acesso ao portal por email
            <span className="block text-xs text-muted-foreground">Os emails ainda só ficam registados no log (UC-18).</span>
          </span>
        </label>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={isPending}>
            {isPending ? "A publicar…" : "Publicar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ activityId, title }: { activityId: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const submit = () =>
    startTransition(async () => {
      const result = await deleteActivity(activityId);
      if (result.error) {
        toast.error(result.error.message);
        return;
      }
      toast.success("Rascunho eliminado.");
      router.push(ROUTES.activities.list);
    });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="destructive" className="h-9 rounded-full px-4">
            <Trash2Icon /> Eliminar
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Eliminar rascunho</DialogTitle>
          <DialogDescription>
            «{title}» ainda não foi publicado e não tem vendas. Será eliminado definitivamente.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Manter
          </Button>
          <Button variant="destructive" onClick={submit} disabled={isPending}>
            {isPending ? "A eliminar…" : "Eliminar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** UC-16 — ECR-25 "Cancelar actividade" (impacto, motivo, password). */
function CancelActivityDialog({ activity }: { activity: ActivityDetail }) {
  const [open, setOpen] = useState(false);
  const [impact, setImpact] = useState<CancellationImpact | null>(null);
  const [reason, setReason] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const openDialog = (next: boolean) => {
    setOpen(next);
    if (next) {
      setImpact(null);
      startTransition(async () => {
        const result = await loadCancellationImpact(activity.id);
        if (result.data) setImpact(result.data);
        else toast.error(result.error.message);
      });
    }
  };

  const submit = () => {
    if (reason.trim().length < MIN_CANCEL_REASON) {
      setErrors({ reason: `Indique o motivo (mínimo ${MIN_CANCEL_REASON} caracteres) — será comunicado aos compradores.` });
      return;
    }
    startTransition(async () => {
      const result = await cancelActivity(activity.id, { reason: reason.trim(), password: password || undefined });
      if (result.error) {
        const fields = firstErrors(result.error);
        setErrors(fields);
        if (Object.keys(fields).length === 0) toast.error(result.error.message);
        return;
      }
      toast.success(
        `Actividade cancelada: ${result.data.rejected} pendente(s) rejeitado(s), ${result.data.toRefund} compra(s) a reembolsar.`,
        { duration: 10_000 },
      );
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={openDialog}>
      <DialogTrigger
        render={
          <Button variant="destructive" className="h-9 rounded-full px-4">
            <BanIcon /> Cancelar actividade
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cancelar actividade</DialogTitle>
          <DialogDescription>
            As vendas fecham, os pagamentos pendentes são rejeitados («Actividade cancelada») e as compras confirmadas
            passam à lista de reembolsos. Nenhum registo é apagado.
          </DialogDescription>
        </DialogHeader>
        <div role="status" className="rounded-xl border border-brand-red/25 bg-brand-red/5 p-3 text-sm">
          {impact ? (
            <>
              <strong>{impact.issuedTickets}</strong> ingresso{impact.issuedTickets === 1 ? "" : "s"} emitido
              {impact.issuedTickets === 1 ? "" : "s"} ({formatKz(impact.confirmedAmount)} confirmados, {impact.confirmedPurchases}{" "}
              compra{impact.confirmedPurchases === 1 ? "" : "s"}) e <strong>{impact.pendingPurchases}</strong> reserva
              {impact.pendingPurchases === 1 ? "" : "s"} pendente{impact.pendingPurchases === 1 ? "" : "s"} ({impact.pendingTickets}{" "}
              ingresso{impact.pendingTickets === 1 ? "" : "s"}).
            </>
          ) : (
            <span className="text-muted-foreground">A calcular o impacto…</span>
          )}
        </div>
        <FormField id="cancel-reason" label="Motivo do cancelamento" required error={errors.reason} hint="Será comunicado aos compradores.">
          <textarea
            id="cancel-reason"
            value={reason}
            rows={3}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
            aria-invalid={errors.reason ? true : undefined}
            className={cn(CONTROL_CLASS, "h-auto py-2")}
          />
        </FormField>
        <FormField
          id="cancel-password"
          label="Confirme com a sua password"
          error={errors.password}
          hint="Ainda não é verificada: o login chega com o UC-A01."
        >
          <input
            id="cancel-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={CONTROL_CLASS}
          />
        </FormField>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Voltar
          </Button>
          <Button variant="destructive" onClick={submit} disabled={isPending || !impact}>
            {isPending ? "A processar…" : "Cancelar actividade"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
