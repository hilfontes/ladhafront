"use client";

import { DownloadIcon, ShieldAlertIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { CONTROL_CLASS } from "@/components/forms/FormField";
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
import { parseMemberFilters, toApiQuery } from "../schemas/member-filters.schema";

/**
 * UC-02 A1 — exporta a lista com os filtros actuais (CSV/PDF). Os dados de
 * saúde ficam de fora por omissão; incluí-los exige um motivo (auditado).
 */
export function ExportMembersDialog() {
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<"csv" | "pdf">("csv");
  const [includeHealthData, setIncludeHealthData] = useState(false);
  const [reason, setReason] = useState("");

  const reasonValid = !includeHealthData || reason.trim().length >= 10;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(toApiQuery(parseMemberFilters(Object.fromEntries(searchParams.entries()))))) {
    if (value !== undefined) query.set(key, String(value));
  }
  query.set("format", format);
  if (includeHealthData) {
    query.set("includeHealthData", "true");
    query.set("reason", reason.trim());
  }
  const href = `${ROUTES.members.export}?${query.toString()}`;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" className="h-10 rounded-full px-4">
            <DownloadIcon /> Exportar
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Exportar associados</DialogTitle>
          <DialogDescription>A exportação usa os filtros aplicados à lista e fica registada na auditoria.</DialogDescription>
        </DialogHeader>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Formato</legend>
          <div className="flex gap-2">
            {(["csv", "pdf"] as const).map((value) => (
              <label
                key={value}
                className="flex flex-1 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium has-checked:border-primary has-checked:bg-primary/5"
              >
                <input type="radio" name="format" checked={format === value} onChange={() => setFormat(value)} className="accent-primary" />
                {value === "csv" ? "CSV (Excel)" : "PDF"}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="space-y-2 rounded-xl border p-3">
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeHealthData}
              onChange={(e) => setIncludeHealthData(e.target.checked)}
              className="mt-0.5 size-4 accent-primary"
            />
            <span>
              <span className="font-medium">Incluir dados de saúde</span>
              <span className="block text-xs text-muted-foreground">Ligação à causa e patologias (RN-09).</span>
            </span>
          </label>
          {includeHealthData && (
            <div className="space-y-1.5">
              <label htmlFor="export-reason" className="flex items-center gap-1.5 text-xs font-medium text-brand-wine">
                <ShieldAlertIcon className="size-3.5" /> Motivo (obrigatório, mínimo 10 caracteres)
              </label>
              <textarea
                id="export-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                maxLength={300}
                className={cn(CONTROL_CLASS, "h-auto py-2")}
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          {reasonValid ? (
            <a
              href={href}
              onClick={() => setOpen(false)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/85"
            >
              <DownloadIcon className="size-4" /> Descarregar
            </a>
          ) : (
            <Button disabled>
              <DownloadIcon /> Descarregar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
