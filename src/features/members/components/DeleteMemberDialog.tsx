"use client";

import { Trash2Icon } from "lucide-react";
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
import { cn } from "@/lib/utils";
import { deleteMember } from "../actions/member-lifecycle";

/** UC-03 A4 — eliminar associado criado por erro (< 24 h, sem pagamentos). */
export function DeleteMemberDialog({ memberId, memberName }: { memberId: string; memberName: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const submit = () => {
    if (reason.trim().length < 10) {
      setError("Indique o motivo (mínimo 10 caracteres).");
      return;
    }
    startTransition(async () => {
      const result = await deleteMember({ id: memberId, reason });
      if (result.error) {
        setError(result.error.fieldErrors.reason?.[0] ?? result.error.message);
        return;
      }
      toast.success("Associado eliminado. O registo fica na auditoria.");
      router.push(ROUTES.members.list);
      router.refresh();
    });
  };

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
          <DialogTitle>Eliminar associado</DialogTitle>
          <DialogDescription>
            Só para fichas criadas por erro nas últimas 24 horas e sem pagamentos. Nos restantes casos, use a inactivação.
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm">
          Vai eliminar a ficha de <strong>{memberName}</strong>. Esta acção não pode ser anulada.
        </p>
        <FormField id="delete-reason" label="Motivo" required error={error}>
          <textarea
            id="delete-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={500}
            aria-invalid={error ? true : undefined}
            className={cn(CONTROL_CLASS, "h-auto py-2")}
          />
        </FormField>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={submit} disabled={isPending}>
            {isPending ? "A eliminar…" : "Eliminar definitivamente"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
