"use client";

import { ImageUpIcon, Trash2Icon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { CONTROL_CLASS, FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { changeLogo, updateOrganization } from "../actions/settings-actions";
import type { Organization } from "../schemas/settings.schema";
import { useSettingsAction } from "./BillingSettingsForms";

const MAX_LOGO_BYTES = 1024 * 1024;

/** UC-19 — ECR-33 dados da organização. */
export function OrganizationForm({ organization }: { organization: Organization }) {
  const [form, setForm] = useState({
    name: organization.name,
    shortName: organization.shortName,
    nif: organization.nif ?? "",
    address: organization.address,
    phones: organization.phones,
    fax: organization.fax ?? "",
    email: organization.email ?? "",
    documentFooter: organization.documentFooter,
  });
  const { errors, isPending, run } = useSettingsAction();
  const field = (key: keyof typeof form, label: string, opts: { required?: boolean; hint?: string; wide?: boolean; textarea?: boolean } = {}) => (
    <FormField
      id={`org-${key}`}
      label={label}
      required={opts.required}
      hint={opts.hint}
      error={errors[key]}
      className={opts.wide ? "sm:col-span-2" : undefined}
    >
      {opts.textarea ? (
        <textarea
          id={`org-${key}`}
          rows={2}
          value={form[key]}
          onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          aria-invalid={errors[key] ? true : undefined}
          className={cn(CONTROL_CLASS, "h-auto py-2")}
        />
      ) : (
        <input
          id={`org-${key}`}
          value={form[key]}
          onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          aria-invalid={errors[key] ? true : undefined}
          className={CONTROL_CLASS}
        />
      )}
    </FormField>
  );

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () =>
            updateOrganization({
              ...form,
              nif: form.nif.trim() || null,
              fax: form.fax.trim() || null,
              email: form.email.trim() || null,
            }),
          () => toast.success("Dados da organização gravados."),
        );
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {field("name", "Nome", { required: true, wide: true })}
        {field("shortName", "Sigla", { required: true })}
        {field("nif", "NIF", { hint: "Opcional; aparece nos recibos." })}
        {field("address", "Morada da sede", { required: true, wide: true, textarea: true })}
        {field("phones", "Telefones")}
        {field("fax", "Fax")}
        {field("email", "Email institucional", { wide: true })}
        {field("documentFooter", "Texto do rodapé dos documentos", { wide: true, textarea: true })}
      </div>
      <div className="flex justify-end">
        <Button type="submit" className="h-10 rounded-full px-5" disabled={isPending}>
          {isPending ? "A gravar…" : "Gravar"}
        </Button>
      </div>
    </form>
  );
}

/** Logótipo dos documentos (PNG/SVG até 1 MB). */
export function LogoUploader({ hasLogo, version }: { hasLogo: boolean; version: string }) {
  const input = useRef<HTMLInputElement>(null);
  const { errors, setErrors, isPending, run } = useSettingsAction();

  const upload = (file: File) => {
    if (file.size > MAX_LOGO_BYTES) {
      setErrors({ logo: "O logótipo tem de ter até 1 MB." });
      return;
    }
    const body = new FormData();
    body.set("logo", file);
    run(
      () => changeLogo(body),
      () => toast.success("Logótipo actualizado."),
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="flex h-20 w-48 items-center justify-center rounded-xl border bg-white p-2">
        {/* eslint-disable-next-line @next/next/no-img-element -- ficheiro do storage privado via route handler */}
        <img
          src={hasLogo ? ROUTES.settingsSections.organizationLogo(version) : "/brand/ladha-logo-transparent.png"}
          alt="Logótipo usado nos documentos"
          className="max-h-full max-w-full object-contain"
        />
      </div>
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-full" disabled={isPending} onClick={() => input.current?.click()}>
            <ImageUpIcon /> {hasLogo ? "Substituir" : "Carregar logótipo"}
          </Button>
          {hasLogo && (
            <Button
              variant="ghost"
              className="rounded-full text-destructive"
              disabled={isPending}
              onClick={() =>
                run(
                  () => changeLogo(new FormData()),
                  () => toast.success("Voltou ao logótipo de origem."),
                )
              }
            >
              <Trash2Icon /> Remover
            </Button>
          )}
        </div>
        <p className={cn("text-xs", errors.logo ? "font-medium text-destructive" : "text-muted-foreground")}>
          {errors.logo ?? (hasLogo ? "Logótipo carregado." : "A usar o logótipo de origem.") + " PNG ou SVG, até 1 MB."}
        </p>
        <input
          ref={input}
          type="file"
          accept="image/png,image/svg+xml"
          className="sr-only"
          aria-label="Ficheiro do logótipo"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) upload(file);
          }}
        />
      </div>
    </div>
  );
}
