"use client";

import { TriangleAlertIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ROUTES } from "@/constants/routes";
import { formatMemberNumber } from "@/lib/format";
import { MEMBER_STATUS_LABEL } from "../constants";
import type { DuplicateMatch } from "../schemas/member.schema";

interface DuplicateMembersDialogProps {
  duplicates: DuplicateMatch[];
  open: boolean;
  isPending: boolean;
  onCancel: () => void;
  onContinue: () => void;
}

/** UC-01 A2 — possível duplicado: cancelar ou continuar (fica na auditoria). */
export function DuplicateMembersDialog({ duplicates, open, isPending, onCancel, onContinue }: DuplicateMembersDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TriangleAlertIcon className="size-5 text-warning" />
            Possível associado duplicado
          </DialogTitle>
          <DialogDescription>
            Já existe(m) associado(s) com o mesmo nome e data de nascimento. Confirme que não é a mesma pessoa.
          </DialogDescription>
        </DialogHeader>
        <ul className="divide-y rounded-xl border">
          {duplicates.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
              <div>
                <p className="font-semibold">{d.fullName}</p>
                <p className="text-xs text-muted-foreground">
                  Nº {formatMemberNumber(d.memberNumber)} · {MEMBER_STATUS_LABEL[d.status]}
                </p>
              </div>
              <a
                href={ROUTES.members.detail(d.id)}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Abrir ficha
              </a>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          Se continuar, o aviso ignorado fica registado na auditoria.
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={isPending}>
            Cancelar
          </Button>
          <Button onClick={onContinue} disabled={isPending}>
            {isPending ? "A registar…" : "Continuar mesmo assim"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
