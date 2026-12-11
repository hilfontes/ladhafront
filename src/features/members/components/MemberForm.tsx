"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { InfoIcon, LockIcon, TriangleAlertIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { type FieldPath, useForm, type UseFormRegisterReturn, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { CONTROL_CLASS, describedBy, FormField, FormSection } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { formatMemberNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ActionError } from "../actions/action-result";
import { createMember } from "../actions/create-member";
import { removeMemberFile, uploadMemberFile } from "../actions/member-files";
import { checkMemberDuplicates } from "../actions/member-lifecycle";
import { updateMember } from "../actions/update-member";
import {
  CLINICAL_SEVERITIES,
  CLINICAL_SEVERITY_LABEL,
  CONDITION_LABEL,
  GUARDIAN_RELATIONSHIP_LABEL,
  type NationalityOptions,
  OCCUPATION_LABEL,
} from "../constants";
import {
  emptyMemberForm,
  hasHemophilia,
  isMinor,
  memberFormFromDetail,
  memberFormSchema,
  type MemberFormValues,
  toMemberPayload,
} from "../schemas/member-form.schema";
import type { DuplicateMatch, MemberCondition, MemberDetail, Province } from "../schemas/member.schema";
import { DuplicateMembersDialog } from "./DuplicateMembersDialog";
import { PhotoPicker, SignedFormPicker } from "./MemberFilePickers";

interface MemberFormProps {
  provinces: Province[];
  /**
   * Gerada no servidor: os nomes dos países (Intl) diferem entre o Node e o
   * browser, e calculá-los no cliente causaria erros de hidratação.
   */
  nationalities: NationalityOptions;
  /** Edição (UC-03); sem ele, registo (UC-01). */
  member?: MemberDetail;
}

const CONDITIONS: MemberCondition[] = ["HEMOPHILIA_A", "HEMOPHILIA_B", "SICKLE_CELL", "VON_WILLEBRAND"];

/** Ficha de Associado — secções A a F, pela ordem da ficha em papel. */
export function MemberForm({ provinces, nationalities, member }: MemberFormProps) {
  const mode = member ? "edit" : "create";
  const [isPending, startTransition] = useTransition();
  const [photo, setPhoto] = useState<{ file: File | null; removeCurrent: boolean }>({ file: null, removeCurrent: false });
  const [signedForm, setSignedForm] = useState<File | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);
  const [duplicateDialogOpen, setDuplicateDialogOpen] = useState(false);
  const [earlyDuplicates, setEarlyDuplicates] = useState<DuplicateMatch[]>([]);
  const router = useRouter();

  const form = useForm<MemberFormValues>({
    resolver: zodResolver(memberFormSchema),
    defaultValues: member ? memberFormFromDetail(member) : emptyMemberForm(),
    mode: "onTouched",
  });
  const { register, control, formState, setValue, getValues } = form;
  const errors = formState.errors;

  const [provinceId, birthDate, occupation, familyHemophilia, familySickleCell, conditions, isMigration, email, clinicalSeverity] =
    useWatch({
      control,
      name: [
        "provinceId",
        "birthDate",
        "occupation",
        "familyHemophilia",
        "familySickleCell",
        "conditions",
        "isMigration",
        "email",
        "clinicalSeverity",
      ],
    });
  const municipalities = provinces.find((p) => String(p.id) === provinceId)?.municipalities ?? [];
  const minor = isMinor(birthDate);

  // ─── Envio ──────────────────────────────────────────────────────────────

  const applyServerError = (error: ActionError) => {
    if (error.code === "POSSIBLE_DUPLICATE_MEMBER" && error.duplicates) {
      setDuplicates(error.duplicates);
      setDuplicateDialogOpen(true);
      return;
    }
    const fields = Object.entries(error.fieldErrors);
    for (const [field, messages] of fields) {
      form.setError(field as FieldPath<MemberFormValues>, { type: "server", message: messages[0] });
    }
    if (fields.length > 0) {
      form.setFocus(fields[0][0] as FieldPath<MemberFormValues>);
      toast.error("Corrija os campos assinalados.");
    } else {
      toast.error(error.message);
    }
  };

  const uploadFiles = async (id: string): Promise<string[]> => {
    const failures: string[] = [];
    if (photo.file) {
      const data = new FormData();
      data.set("file", photo.file);
      const result = await uploadMemberFile(id, "photo", data);
      if (result.error) failures.push(`Fotografia: ${result.error.message}`);
    } else if (photo.removeCurrent) {
      const result = await removeMemberFile(id, "photo");
      if (result.error) failures.push(`Fotografia: ${result.error.message}`);
    }
    if (signedForm) {
      const data = new FormData();
      data.set("file", signedForm);
      const result = await uploadMemberFile(id, "signed-form", data);
      if (result.error) failures.push(`Ficha assinada: ${result.error.message}`);
    }
    return failures;
  };

  const submit = (values: MemberFormValues, acknowledgeDuplicates = false) =>
    startTransition(async () => {
      const payload = toMemberPayload(values, mode);
      let id: string;
      let successMessage: string;
      if (member) {
        const result = await updateMember(member.id, payload);
        if (result.error) return applyServerError(result.error);
        id = result.data.id;
        successMessage = "Ficha actualizada.";
      } else {
        const result = await createMember({ ...payload, acknowledgePossibleDuplicates: acknowledgeDuplicates });
        if (result.error) return applyServerError(result.error);
        id = result.data.id;
        successMessage = `Associado nº ${formatMemberNumber(result.data.memberNumber)} registado com sucesso.`;
      }

      setDuplicateDialogOpen(false);
      const failures = await uploadFiles(id);
      toast.success(successMessage);
      failures.forEach((message) => toast.error(message));
      router.push(ROUTES.members.detail(id));
      router.refresh();
    });

  /** UC-01 passo 5 — aviso antecipado (não bloqueia o registo). */
  const checkEarlyDuplicates = async () => {
    const { fullName, birthDate: birth } = getValues();
    if (fullName.trim().length < 3 || !/^\d{4}-\d{2}-\d{2}$/.test(birth)) return;
    setEarlyDuplicates(await checkMemberDuplicates({ fullName, birthDate: birth, excludeId: member?.id }));
  };

  // ─── Auxiliares de render ─────────────────────────────────────────────────

  const controlProps = (name: FieldPath<MemberFormValues>, hint = false) => {
    const message = name.split(".").reduce<unknown>(
      (node, key) => (node as Record<string, unknown> | undefined)?.[key],
      errors,
    ) as { message?: string } | undefined;
    return {
      id: name,
      "aria-invalid": message?.message ? true : undefined,
      "aria-describedby": describedBy(name, { error: message?.message, hint }),
    };
  };
  const errorOf = (name: FieldPath<MemberFormValues>) =>
    (
      name.split(".").reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], errors) as
        | { message?: string }
        | undefined
    )?.message;

  const occupationChanged = member && occupation && occupation !== member.occupation;
  const emailChanged = member && (email ?? "").trim().toLowerCase() !== (member.email ?? "");
  const admissionLocked = Boolean(member && !member.permissions.canEditAdmissionDate);

  return (
    <form onSubmit={form.handleSubmit((values) => submit(values))} noValidate className="space-y-6">
      {/* A — Identificação */}
      <FormSection letter="A" title="Identificação">
        <div className="grid gap-6 md:grid-cols-[1fr_auto]">
          <div className="grid gap-4 sm:grid-cols-2">
            {member && (
              <div className="space-y-1.5 sm:col-span-2">
                <p className="text-sm font-medium">Nº de associado</p>
                <p className="flex h-10 items-center gap-2 rounded-xl border bg-muted px-3 font-mono text-sm">
                  <LockIcon className="size-3.5 text-muted-foreground" />
                  {formatMemberNumber(member.memberNumber)}
                </p>
              </div>
            )}
            <FormField id="fullName" label="Nome completo" required error={errorOf("fullName")} className="sm:col-span-2">
              <input
                {...register("fullName", { onBlur: checkEarlyDuplicates })}
                {...controlProps("fullName")}
                autoComplete="name"
                className={CONTROL_CLASS}
              />
            </FormField>
            <FormField
              id="birthDate"
              label="Data de nascimento"
              required
              error={errorOf("birthDate")}
              hint={birthDate && !errorOf("birthDate") && minor ? "Menor de idade — preencha a secção E." : undefined}
            >
              <input
                type="date"
                {...register("birthDate", { onBlur: checkEarlyDuplicates })}
                {...controlProps("birthDate", minor)}
                className={CONTROL_CLASS}
              />
            </FormField>
            <FormField id="nationality" label="Nacionalidade" required error={errorOf("nationality")}>
              <select {...register("nationality")} {...controlProps("nationality")} className={CONTROL_CLASS}>
                <optgroup label="Mais frequentes">
                  {nationalities.common.map((n) => (
                    <option key={n.code} value={n.code}>
                      {n.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Outras">
                  {nationalities.others.map((n) => (
                    <option key={n.code} value={n.code}>
                      {n.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </FormField>
            <FormField id="idDocumentNumber" label="Nº BI / Passaporte" error={errorOf("idDocumentNumber")}>
              <input
                {...register("idDocumentNumber")}
                {...controlProps("idDocumentNumber")}
                className={cn(CONTROL_CLASS, "uppercase")}
              />
            </FormField>
          </div>
          <PhotoPicker
            memberId={member?.id}
            hasCurrentPhoto={Boolean(member?.hasPhoto)}
            file={photo.file}
            removeCurrent={photo.removeCurrent}
            onChange={setPhoto}
            onError={(message) => toast.error(message)}
          />
        </div>

        {earlyDuplicates.length > 0 && (
          <div role="status" className="mt-4 flex gap-3 rounded-xl border border-warning/30 bg-warning/5 p-3 text-sm">
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" />
            <div>
              <p className="font-medium">Possível duplicado — mesmo nome e data de nascimento:</p>
              <ul className="mt-1 space-y-0.5">
                {earlyDuplicates.map((d) => (
                  <li key={d.id}>
                    <a
                      href={ROUTES.members.detail(d.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline"
                    >
                      Nº {formatMemberNumber(d.memberNumber)} — {d.fullName}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </FormSection>

      {/* B — Residência e contactos */}
      <FormSection letter="B" title="Residência e contactos">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="address" label="Morada" required error={errorOf("address")} className="sm:col-span-2" hint="Bairro, rua, casa e ponto de referência.">
            <input
              {...register("address")}
              {...controlProps("address", true)}
              autoComplete="street-address"
              className={CONTROL_CLASS}
            />
          </FormField>
          <FormField id="provinceId" label="Província" required error={errorOf("provinceId")}>
            <select
              {...register("provinceId", {
                onChange: () => setValue("municipalityId", "", { shouldValidate: false }),
              })}
              {...controlProps("provinceId")}
              className={CONTROL_CLASS}
            >
              <option value="">Escolha…</option>
              {provinces.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="municipalityId" label="Município" required error={errorOf("municipalityId")}>
            <select
              {...register("municipalityId")}
              {...controlProps("municipalityId")}
              disabled={municipalities.length === 0}
              className={CONTROL_CLASS}
            >
              <option value="">{provinceId ? "Escolha…" : "Escolha primeiro a província"}</option>
              {municipalities.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="phone" label="Telefone principal" required error={errorOf("phone")} hint="Ex.: 923 000 000">
            <input
              type="tel"
              {...register("phone")}
              {...controlProps("phone", true)}
              autoComplete="tel"
              inputMode="tel"
              className={CONTROL_CLASS}
            />
          </FormField>
          <FormField id="phoneAlt" label="Telefone alternativo" error={errorOf("phoneAlt")}>
            <input type="tel" {...register("phoneAlt")} {...controlProps("phoneAlt")} inputMode="tel" className={CONTROL_CLASS} />
          </FormField>
          <FormField
            id="email"
            label="Email"
            error={errorOf("email")}
            className="sm:col-span-2"
            hint={
              emailChanged
                ? "O email identifica a conta do portal do associado."
                : "Necessário para o associado aceder ao portal (UC-04)."
            }
          >
            <input type="email" {...register("email")} {...controlProps("email", true)} autoComplete="email" className={CONTROL_CLASS} />
          </FormField>
        </div>
      </FormSection>

      {/* C — Situação profissional */}
      <FormSection letter="C" title="Situação profissional">
        <fieldset aria-describedby={errorOf("occupation") ? "occupation-error" : undefined}>
          <legend className="sr-only">Situação profissional</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(OCCUPATION_LABEL) as (keyof typeof OCCUPATION_LABEL)[]).map((value) => (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium has-checked:border-primary has-checked:bg-primary/5 has-checked:text-primary"
              >
                <input type="radio" value={value} {...register("occupation")} className="accent-primary" />
                {OCCUPATION_LABEL[value]}
              </label>
            ))}
          </div>
          {errorOf("occupation") && (
            <p id="occupation-error" role="alert" className="mt-1.5 text-xs font-medium text-destructive">
              {errorOf("occupation")}
            </p>
          )}
        </fieldset>
        {occupation === "OTHER" && (
          <FormField id="occupationOther" label="Especificar" required error={errorOf("occupationOther")} className="mt-4 max-w-md" hint="Ex.: Reformado, Desempregado">
            <input {...register("occupationOther")} {...controlProps("occupationOther", true)} className={CONTROL_CLASS} />
          </FormField>
        )}
        {occupationChanged && (
          <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
            <InfoIcon className="size-3.5" />
            Se a quota variar por categoria (UC-06), o novo valor aplica-se a partir do mês seguinte.
          </p>
        )}
      </FormSection>

      {/* D — Ligação à causa */}
      <FormSection
        letter="D"
        title="Ligação à causa"
        description="Dados de saúde: confidenciais (RN-09). Sem nenhuma opção marcada, o associado é «Amigo da LADHA»."
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <FamilyLink
              label="Familiar de hemofílico"
              checked={familyHemophilia}
              checkbox={register("familyHemophilia")}
              details={register("familyHemophiliaDetails")}
              detailsId="familyHemophiliaDetails"
              error={errorOf("familyHemophiliaDetails")}
            />
            <FamilyLink
              label="Familiar de drepanocitose"
              checked={familySickleCell}
              checkbox={register("familySickleCell")}
              details={register("familySickleCellDetails")}
              detailsId="familySickleCellDetails"
              error={errorOf("familySickleCellDetails")}
            />
          </div>
          <fieldset className="rounded-xl border p-4" aria-describedby={errorOf("conditions") ? "conditions-error" : undefined}>
            <legend className="px-1 text-sm font-medium">Doença hematológica do próprio</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {CONDITIONS.map((condition) => (
                <label key={condition} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                  <input type="checkbox" value={condition} {...register("conditions")} className="size-4 accent-primary" />
                  {CONDITION_LABEL[condition]}
                </label>
              ))}
            </div>
            {errorOf("conditions") && (
              <p id="conditions-error" role="alert" className="mt-2 text-xs font-medium text-destructive">
                {errorOf("conditions")}
              </p>
            )}
            {hasHemophilia(conditions) && (
              <fieldset className="mt-3 rounded-lg border border-dashed p-3">
                <legend className="px-1 text-sm font-medium">
                  Classificação clínica da hemofilia <span className="font-normal text-muted-foreground">(opcional)</span>
                </legend>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1" role="radiogroup">
                  {CLINICAL_SEVERITIES.map((severity) => (
                    <label key={severity} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                      <input
                        type="radio"
                        value={severity}
                        {...register("clinicalSeverity")}
                        className="size-4 accent-primary"
                      />
                      {CLINICAL_SEVERITY_LABEL[severity]}
                    </label>
                  ))}
                  {clinicalSeverity !== "" && (
                    <button
                      type="button"
                      onClick={() => setValue("clinicalSeverity", "", { shouldDirty: true })}
                      className="ml-auto text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                    >
                      Limpar
                    </button>
                  )}
                </div>
              </fieldset>
            )}
            {conditions.length > 0 && (
              <label className="mt-3 flex items-start gap-2 rounded-lg bg-muted p-3 text-sm">
                <input
                  type="checkbox"
                  {...register("healthDataConsent")}
                  {...controlProps("healthDataConsent")}
                  className="mt-0.5 size-4 accent-primary"
                />
                <span>
                  O titular (ou o seu representante legal) autorizou o tratamento dos dados de saúde.
                  {errorOf("healthDataConsent") && (
                    <span id="healthDataConsent-error" role="alert" className="mt-1 block text-xs font-medium text-destructive">
                      {errorOf("healthDataConsent")}
                    </span>
                  )}
                </span>
              </label>
            )}
          </fieldset>
        </div>
        <div className="mt-5 space-y-1.5">
          <p className="text-sm font-medium">Ficha assinada (digitalização)</p>
          <SignedFormPicker
            memberId={member?.id}
            hasCurrent={Boolean(member?.hasSignedForm)}
            file={signedForm}
            onChange={setSignedForm}
            onError={(message) => toast.error(message)}
          />
        </div>
      </FormSection>

      {/* E — Encarregado de educação (só menores) */}
      {minor && (
        <FormSection letter="E" title="Encarregado de educação" description="Obrigatório para menores de 18 anos.">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="guardian.name" label="Nome do encarregado" required error={errorOf("guardian.name")}>
              <input {...register("guardian.name")} {...controlProps("guardian.name")} className={CONTROL_CLASS} />
            </FormField>
            <FormField id="guardian.relationship" label="Parentesco" required error={errorOf("guardian.relationship")}>
              <select {...register("guardian.relationship")} {...controlProps("guardian.relationship")} className={CONTROL_CLASS}>
                <option value="">Escolha…</option>
                {(Object.keys(GUARDIAN_RELATIONSHIP_LABEL) as (keyof typeof GUARDIAN_RELATIONSHIP_LABEL)[]).map((value) => (
                  <option key={value} value={value}>
                    {GUARDIAN_RELATIONSHIP_LABEL[value]}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="guardian.phone" label="Telefone do encarregado" required error={errorOf("guardian.phone")}>
              <input type="tel" {...register("guardian.phone")} {...controlProps("guardian.phone")} inputMode="tel" className={CONTROL_CLASS} />
            </FormField>
            <FormField
              id="guardian.email"
              label="Email do encarregado"
              error={errorOf("guardian.email")}
              hint="Se existir, é usado para o acesso ao portal."
            >
              <input type="email" {...register("guardian.email")} {...controlProps("guardian.email", true)} className={CONTROL_CLASS} />
            </FormField>
          </div>
        </FormSection>
      )}

      {/* F — Dados administrativos */}
      <FormSection letter="F" title="Dados administrativos">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="admissionDate"
            label="Data de admissão"
            required
            error={errorOf("admissionDate")}
            hint={
              admissionLocked
                ? "Bloqueada: já existem pagamentos confirmados."
                : "As quotas contam a partir do mês de admissão."
            }
          >
            <input
              type="date"
              {...register("admissionDate")}
              {...controlProps("admissionDate", true)}
              disabled={admissionLocked}
              className={CONTROL_CLASS}
            />
          </FormField>
          <FormField id="notes" label="Observações internas" error={errorOf("notes")} className="sm:col-span-2" hint="Nunca visíveis ao associado.">
            <textarea
              {...register("notes")}
              {...controlProps("notes", true)}
              rows={3}
              className={cn(CONTROL_CLASS, "h-auto py-2")}
            />
          </FormField>
        </div>

        {!member && (
          <div className="mt-5 rounded-xl border border-dashed p-4">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" {...register("isMigration")} className="size-4 accent-primary" />
              Associado já existente (migração de ficha em papel)
            </label>
            {isMigration && (
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <FormField
                  id="migration.memberNumber"
                  label="Nº da ficha em papel"
                  error={errorOf("migration.memberNumber")}
                  hint="Vazio = nº automático."
                >
                  <input inputMode="numeric" {...register("migration.memberNumber")} {...controlProps("migration.memberNumber", true)} className={CONTROL_CLASS} />
                </FormField>
                <FormField
                  id="migration.duesPaidThrough"
                  label="Quotas regularizadas até"
                  error={errorOf("migration.duesPaidThrough")}
                  hint="Mês/ano (inclusive)."
                >
                  <input type="month" {...register("migration.duesPaidThrough")} {...controlProps("migration.duesPaidThrough", true)} className={CONTROL_CLASS} />
                </FormField>
                <label className="flex items-center gap-2 self-center text-sm">
                  <input type="checkbox" {...register("migration.joiningFeePaid")} className="size-4 accent-primary" />
                  Jóia já paga
                </label>
              </div>
            )}
          </div>
        )}
      </FormSection>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-end gap-3 border-t bg-background/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <p className="mr-auto text-xs text-muted-foreground">
          Campos com <span className="text-brand-red">*</span> são obrigatórios.
        </p>
        <Link
          href={member ? ROUTES.members.detail(member.id) : ROUTES.members.list}
          className="rounded-full border px-4 py-2 text-sm font-semibold hover:bg-muted"
        >
          Cancelar
        </Link>
        <Button type="submit" disabled={isPending} className="h-10 rounded-full px-5">
          {isPending ? "A guardar…" : member ? "Guardar alterações" : "Registar associado"}
        </Button>
      </div>

      <DuplicateMembersDialog
        open={duplicateDialogOpen}
        duplicates={duplicates}
        isPending={isPending}
        onCancel={() => setDuplicateDialogOpen(false)}
        onContinue={() => submit(getValues(), true)}
      />
    </form>
  );
}

interface FamilyLinkProps {
  label: string;
  checked: boolean;
  checkbox: UseFormRegisterReturn;
  details: UseFormRegisterReturn;
  detailsId: string;
  error?: string;
}

/** "Familiar de …" + linha "nome do familiar / parentesco" (como na ficha). */
function FamilyLink({ label, checked, checkbox, details, detailsId, error }: FamilyLinkProps) {
  return (
    <div className="rounded-xl border p-4">
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" {...checkbox} className="size-4 accent-primary" />
        {label}
      </label>
      {checked && (
        <FormField id={detailsId} label="Nome do familiar e grau de parentesco" required error={error} className="mt-3">
          <input
            {...details}
            id={detailsId}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(detailsId, { error })}
            placeholder="Ex.: Filho — Pedro Mendes"
            className={CONTROL_CLASS}
          />
        </FormField>
      )}
    </div>
  );
}
