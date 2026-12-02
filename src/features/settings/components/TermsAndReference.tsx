"use client";

import { CheckIcon, PencilIcon, PlusIcon, SendIcon, XIcon } from "lucide-react";
import { useState } from "react";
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
import { publishTerms, saveMunicipality } from "../actions/settings-actions";
import type { ReferenceTables, TermsVersion } from "../schemas/settings.schema";
import { useSettingsAction } from "./BillingSettingsForms";
import { Notice } from "./settings-ui";

const MIN_TERMS = 50;

/** UC-19 — ECR-36 "Publicar nova versão". */
export function PublishTermsDialog({ current }: { current: TermsVersion | null }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(current?.title ?? "Termos de utilização e Política de Privacidade");
  const [content, setContent] = useState(current?.content ?? "");
  const { errors, isPending, run } = useSettingsAction();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="rounded-full">
            <SendIcon /> Publicar nova versão
          </Button>
        }
      />
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Publicar nova versão</DialogTitle>
          <DialogDescription>
            A versão {(current?.version ?? 0) + 1} substitui a actual. As anteriores ficam guardadas e não se alteram.
          </DialogDescription>
        </DialogHeader>
        <Notice tone="warning">
          Os associados terão de aceitar a nova versão no próximo login (quando o login existir, UC-A01).
        </Notice>
        <div className="space-y-3">
          <FormField id="terms-title" label="Título" required error={errors.title}>
            <input
              id="terms-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={errors.title ? true : undefined}
              className={CONTROL_CLASS}
            />
          </FormField>
          <FormField
            id="terms-content"
            label="Texto"
            required
            error={errors.content}
            hint={`${content.trim().length} caracteres (mínimo ${MIN_TERMS}).`}
          >
            <textarea
              id="terms-content"
              rows={12}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              aria-invalid={errors.content ? true : undefined}
              className={cn(CONTROL_CLASS, "h-auto py-2")}
            />
          </FormField>
        </div>
        <DialogFooter>
          <Button
            disabled={isPending || content.trim().length < MIN_TERMS}
            onClick={() =>
              run(
                () => publishTerms({ title, content }),
                () => {
                  toast.success("Nova versão publicada.");
                  setOpen(false);
                },
              )
            }
          >
            {isPending ? "A publicar…" : "Publicar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** UC-19 — ECR-34 províncias e municípios (os únicos editáveis nesta versão). */
export function ProvincesEditor({ provinces }: { provinces: ReferenceTables["provinces"] }) {
  return (
    <div className="divide-y rounded-2xl border bg-card shadow-xs">
      {provinces.map((p) => (
        <details key={p.id} className="group">
          <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 font-medium hover:bg-muted/40">
            <span>{p.name}</span>
            <span className="text-xs font-normal text-muted-foreground">{p.municipalities.length} municípios</span>
          </summary>
          <div className="space-y-2 px-4 pb-4">
            <ul className="divide-y rounded-xl border">
              {p.municipalities.map((m) => (
                <MunicipalityRow key={m.id} provinceId={p.id} municipality={m} />
              ))}
            </ul>
            <AddMunicipality provinceId={p.id} />
          </div>
        </details>
      ))}
    </div>
  );
}

function MunicipalityRow({
  provinceId,
  municipality,
}: {
  provinceId: number;
  municipality: ReferenceTables["provinces"][number]["municipalities"][number];
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(municipality.name);
  const { errors, isPending, run } = useSettingsAction();
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
      {editing ? (
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <input
            aria-label={`Novo nome de ${municipality.name}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={errors.name ? true : undefined}
            className={cn(CONTROL_CLASS, "h-9 max-w-xs")}
          />
          <Button
            size="sm"
            disabled={isPending}
            onClick={() =>
              run(
                () => saveMunicipality(municipality.id, { provinceId, name }),
                () => {
                  toast.success("Município alterado.");
                  setEditing(false);
                },
              )
            }
          >
            <CheckIcon /> Gravar
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
            <XIcon /> Cancelar
          </Button>
          {errors.name && <p className="w-full text-xs text-destructive">{errors.name}</p>}
        </div>
      ) : (
        <>
          <span>
            {municipality.name}{" "}
            <span className="text-xs text-muted-foreground">
              · {municipality.members} associado{municipality.members === 1 ? "" : "s"}
            </span>
          </span>
          <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
            <PencilIcon /> Renomear
          </Button>
        </>
      )}
    </li>
  );
}

function AddMunicipality({ provinceId }: { provinceId: number }) {
  const [name, setName] = useState("");
  const { errors, isPending, run } = useSettingsAction();
  return (
    <form
      className="flex flex-wrap items-start gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => saveMunicipality(null, { provinceId, name }),
          () => {
            toast.success("Município acrescentado.");
            setName("");
          },
        );
      }}
    >
      <div className="min-w-48 flex-1">
        <input
          aria-label="Nome do novo município"
          placeholder="Novo município…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={errors.name ? true : undefined}
          className={cn(CONTROL_CLASS, "h-9")}
        />
        {(errors.name ?? errors.provinceId) && (
          <p className="mt-1 text-xs text-destructive">{errors.name ?? errors.provinceId}</p>
        )}
      </div>
      <Button type="submit" size="sm" variant="outline" disabled={isPending || name.trim().length < 2}>
        <PlusIcon /> Acrescentar
      </Button>
    </form>
  );
}
