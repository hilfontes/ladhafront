"use client";

import { CircleAlertIcon, EyeIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { CONTROL_CLASS, describedBy, FormField, FormSection } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { firstErrors } from "@/lib/actions/action-result";
import { isoToLuandaInput, luandaInputToIso } from "@/lib/format";
import { cn } from "@/lib/utils";
import { createActivity, updateActivity } from "../../actions/activity-actions";
import { ACTIVITY_CATEGORY_LABEL, ACTIVITY_EDIT_MODE_HINT } from "../../constants";
import type { ActivityCategory, ActivityDetail, ActivityInput } from "../../schemas/activity.schema";
import { RichText } from "../../utils/rich-text";

type Field =
  | "title"
  | "category"
  | "description"
  | "startsAt"
  | "endsAt"
  | "location"
  | "city"
  | "capacity"
  | "salesStartAt"
  | "salesEndAt"
  | "maxPerPurchase"
  | "visibleInPortal";

/** Campos editáveis por modo (espelha as regras do backend, UC-13). */
const EDITABLE: Record<ActivityDetail["editMode"], readonly Field[] | "ALL"> = {
  FULL: "ALL",
  WITH_SALES: ["description", "location", "city", "startsAt", "endsAt", "salesEndAt", "capacity"],
  SALES_CLOSED: ["description", "location", "city"],
  READ_ONLY: [],
};

interface TicketRow {
  key: string;
  id: string | null;
  name: string;
  price: string;
  quantity: string;
  membersOnly: boolean;
  requiresDuesUpToDate: boolean;
  active: boolean;
}

let rowCounter = 0;
const newRow = (name = ""): TicketRow => ({
  key: `new-${++rowCounter}`,
  id: null,
  name,
  price: "",
  quantity: "",
  membersOnly: false,
  requiresDuesUpToDate: false,
  active: true,
});

/**
 * Valor do datetime-local → ISO. Se não mudou, devolve o ISO original (com
 * segundos): o backend compara as datas ao segundo e recusa alterar campos
 * bloqueados.
 */
function toIso(local: string, original: string | null | undefined): string | null {
  if (original && local === isoToLuandaInput(original)) return original;
  return luandaInputToIso(local);
}

const toNumber = (value: string): number | null => {
  const trimmed = value.trim().replace(",", ".");
  if (trimmed === "") return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : NaN;
};

interface ActivityFormProps {
  /** Ausente = nova actividade. */
  activity?: ActivityDetail;
}

/** UC-13 — Formulário da actividade e tipos de ingresso (ECR-18). */
export function ActivityForm({ activity }: ActivityFormProps) {
  const isEdit = activity !== undefined;
  const mode = activity?.editMode ?? "FULL";
  const editable = EDITABLE[mode];
  const can = (field: Field) => editable === "ALL" || editable.includes(field);
  const locked = new Set(activity?.lockedTicketTypeIds ?? []);
  const typesLocked = mode === "SALES_CLOSED" || mode === "READ_ONLY";

  const [title, setTitle] = useState(activity?.title ?? "");
  const [category, setCategory] = useState<ActivityCategory>(activity?.category ?? "FUNDRAISING");
  const [description, setDescription] = useState(activity?.description ?? "");
  const [preview, setPreview] = useState(false);
  const [startsAt, setStartsAt] = useState(isoToLuandaInput(activity?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(isoToLuandaInput(activity?.endsAt ?? null));
  const [location, setLocation] = useState(activity?.location ?? "");
  const [city, setCity] = useState(activity?.city ?? "");
  const [capacity, setCapacity] = useState(activity?.capacity?.toString() ?? "");
  const [salesStartAt, setSalesStartAt] = useState(isoToLuandaInput(activity?.salesStartAt ?? null));
  const [salesEndAt, setSalesEndAt] = useState(isoToLuandaInput(activity?.salesEndAt ?? null));
  const [maxPerPurchase, setMaxPerPurchase] = useState(String(activity?.maxPerPurchase ?? 10));
  const [visibleInPortal, setVisibleInPortal] = useState(activity?.visibleInPortal ?? true);
  const [notifyMembers, setNotifyMembers] = useState(false);
  const [rows, setRows] = useState<TicketRow[]>(
    activity
      ? activity.ticketTypes.map((type) => ({
          key: type.id,
          id: type.id,
          name: type.name,
          price: String(type.price),
          quantity: type.quantity?.toString() ?? "",
          membersOnly: type.membersOnly,
          requiresDuesUpToDate: type.requiresDuesUpToDate,
          active: type.active,
        }))
      : [newRow("Normal")],
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, startTransition] = useTransition();
  const router = useRouter();

  const soldOf = (id: string | null) => activity?.ticketTypes.find((t) => t.id === id)?.sold ?? 0;
  const updateRow = (key: string, patch: Partial<TicketRow>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  const buildInput = (): ActivityInput | null => {
    const local: Record<string, string> = {};
    if (title.trim().length < 5) local.title = "O título tem de 5 a 120 caracteres.";
    const capacityValue = toNumber(capacity);
    const maxValue = toNumber(maxPerPurchase);
    if (Number.isNaN(capacityValue)) local.capacity = "Indique um número (ou deixe vazio = sem limite).";
    if (Number.isNaN(maxValue)) local.maxPerPurchase = "Indique um número.";
    const ticketTypes = rows.map((row, index) => {
      const price = toNumber(row.price);
      const quantity = toNumber(row.quantity);
      if (price === null || Number.isNaN(price) || price < 0) local[`ticketTypes.${index}.price`] = "Preço em Kz (0 = gratuito).";
      if (Number.isNaN(quantity)) local[`ticketTypes.${index}.quantity`] = "Indique um número (vazio = sem limite).";
      return {
        id: row.id,
        name: row.name.trim(),
        price: price !== null && !Number.isNaN(price) ? price : 0,
        quantity: quantity !== null && !Number.isNaN(quantity) ? Math.trunc(quantity) : null,
        membersOnly: row.membersOnly,
        requiresDuesUpToDate: row.requiresDuesUpToDate,
        active: row.active,
      };
    });
    setErrors(local);
    if (Object.keys(local).length > 0) return null;
    return {
      title: title.trim(),
      category,
      description: description.trim() || null,
      startsAt: toIso(startsAt, activity?.startsAt),
      endsAt: toIso(endsAt, activity?.endsAt),
      location: location.trim() || null,
      city: city.trim() || null,
      capacity: capacityValue !== null ? Math.trunc(capacityValue) : null,
      salesStartAt: toIso(salesStartAt, activity?.salesStartAt),
      salesEndAt: toIso(salesEndAt, activity?.salesEndAt),
      maxPerPurchase: maxValue !== null ? Math.trunc(maxValue) : null,
      visibleInPortal,
      ticketTypes,
    };
  };

  const handleErrors = (fieldErrors: Record<string, string>, message: string) => {
    setErrors(fieldErrors);
    toast.error(Object.keys(fieldErrors).length > 0 ? "Reveja os campos assinalados." : message);
  };

  const submitCreate = (publish: boolean) => {
    const input = buildInput();
    if (!input) return;
    startTransition(async () => {
      const result = await createActivity({ ...input, publish, notifyMembers: publish && notifyMembers });
      if (result.error) {
        handleErrors(firstErrors(result.error), result.error.message);
        return;
      }
      toast.success(publish ? "Actividade publicada." : "Rascunho guardado.");
      router.push(ROUTES.activities.detail(result.data.id));
    });
  };

  const submitEdit = () => {
    if (!activity) return;
    const input = buildInput();
    if (!input) return;
    const scheduleOrPlaceChanged =
      input.startsAt !== activity.startsAt ||
      input.endsAt !== activity.endsAt ||
      (input.location ?? "") !== activity.location ||
      (input.city ?? "") !== activity.city;
    if (
      scheduleOrPlaceChanged &&
      activity.buyers > 0 &&
      !window.confirm(
        `${activity.buyers} comprador${activity.buyers === 1 ? " será notificado" : "es serão notificados"} da alteração da data ou do local. Continuar?`,
      )
    ) {
      return;
    }
    startTransition(async () => {
      const result = await updateActivity(activity.id, input);
      if (result.error) {
        handleErrors(firstErrors(result.error), result.error.message);
        return;
      }
      toast.success("Alterações guardadas.");
      if (result.data.warning) toast.info(result.data.warning, { duration: 8_000 });
      router.push(ROUTES.activities.detail(activity.id));
    });
  };

  const hint = ACTIVITY_EDIT_MODE_HINT[mode];
  const err = (field: string) => errors[field];

  return (
    <form
      className="space-y-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (isEdit) submitEdit();
        else submitCreate(false);
      }}
    >
      {hint && (
        <p className="flex gap-2 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm">
          <CircleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" /> {hint}
        </p>
      )}

      <FormSection letter="A" title="Actividade" description="Num rascunho só o título e a categoria são obrigatórios.">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="act-title" label="Título" required error={err("title")} hint="5 a 120 caracteres" className="sm:col-span-2">
            <input
              id="act-title"
              value={title}
              maxLength={120}
              disabled={!can("title")}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={err("title") ? true : undefined}
              aria-describedby={describedBy("act-title", { error: err("title"), hint: true })}
              className={CONTROL_CLASS}
            />
          </FormField>
          <FormField id="act-category" label="Categoria" required error={err("category")}>
            <select
              id="act-category"
              value={category}
              disabled={!can("category")}
              onChange={(e) => setCategory(e.target.value as ActivityCategory)}
              className={CONTROL_CLASS}
            >
              {(Object.keys(ACTIVITY_CATEGORY_LABEL) as ActivityCategory[]).map((value) => (
                <option key={value} value={value}>
                  {ACTIVITY_CATEGORY_LABEL[value]}
                </option>
              ))}
            </select>
          </FormField>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={visibleInPortal}
              disabled={!can("visibleInPortal")}
              onChange={(e) => setVisibleInPortal(e.target.checked)}
              className="size-4 accent-primary"
            />
            Visível no portal do associado
          </label>
          <FormField
            id="act-description"
            label={
              <span className="flex items-center justify-between gap-2">
                <span>Descrição</span>
                <button
                  type="button"
                  onClick={() => setPreview((p) => !p)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  {preview ? <PencilIcon className="size-3" /> : <EyeIcon className="size-3" />}
                  {preview ? "Editar" : "Pré-visualizar"}
                </button>
              </span>
            }
            error={err("description")}
            hint="Até 5000 caracteres. **negrito**, listas com «- » e [ligação](https://…)."
            className="sm:col-span-2"
          >
            {preview ? (
              <div className="min-h-32 rounded-xl border bg-muted/30 p-3 text-sm">
                {description.trim() ? <RichText text={description} /> : <span className="text-muted-foreground">Sem descrição.</span>}
              </div>
            ) : (
              <textarea
                id="act-description"
                value={description}
                rows={6}
                maxLength={5000}
                disabled={!can("description")}
                onChange={(e) => setDescription(e.target.value)}
                aria-invalid={err("description") ? true : undefined}
                aria-describedby={describedBy("act-description", { error: err("description"), hint: true })}
                className={cn(CONTROL_CLASS, "h-auto py-2")}
              />
            )}
          </FormField>
        </div>
      </FormSection>

      <FormSection letter="B" title="Data, local e vendas" description="Horas de Luanda.">
        <div className="grid gap-4 sm:grid-cols-2">
          <DateTimeField id="act-starts" label="Início" value={startsAt} onChange={setStartsAt} disabled={!can("startsAt")} error={err("startsAt")} />
          <DateTimeField id="act-ends" label="Fim" value={endsAt} onChange={setEndsAt} disabled={!can("endsAt")} error={err("endsAt")} />
          <FormField id="act-location" label="Local" error={err("location")} hint="Nome do local">
            <input
              id="act-location"
              value={location}
              maxLength={200}
              disabled={!can("location")}
              onChange={(e) => setLocation(e.target.value)}
              aria-invalid={err("location") ? true : undefined}
              className={CONTROL_CLASS}
            />
          </FormField>
          <FormField id="act-city" label="Morada" error={err("city")} hint="Morada / cidade">
            <input
              id="act-city"
              value={city}
              maxLength={120}
              disabled={!can("city")}
              onChange={(e) => setCity(e.target.value)}
              aria-invalid={err("city") ? true : undefined}
              className={CONTROL_CLASS}
            />
          </FormField>
          <DateTimeField
            id="act-sales-start"
            label="Início das vendas"
            hint="Vazio = no momento da publicação"
            value={salesStartAt}
            onChange={setSalesStartAt}
            disabled={!can("salesStartAt")}
            error={err("salesStartAt")}
          />
          <DateTimeField
            id="act-sales-end"
            label="Fim das vendas"
            hint="Vazio = início da actividade"
            value={salesEndAt}
            onChange={setSalesEndAt}
            disabled={!can("salesEndAt")}
            error={err("salesEndAt")}
          />
          <FormField id="act-capacity" label="Lotação total" error={err("capacity")} hint="Vazio = sem limite">
            <input
              id="act-capacity"
              inputMode="numeric"
              value={capacity}
              disabled={!can("capacity")}
              onChange={(e) => setCapacity(e.target.value)}
              aria-invalid={err("capacity") ? true : undefined}
              className={CONTROL_CLASS}
            />
          </FormField>
          <FormField id="act-max" label="Máx. de ingressos por compra" error={err("maxPerPurchase")} hint="Por omissão 10">
            <input
              id="act-max"
              inputMode="numeric"
              value={maxPerPurchase}
              disabled={!can("maxPerPurchase")}
              onChange={(e) => setMaxPerPurchase(e.target.value)}
              aria-invalid={err("maxPerPurchase") ? true : undefined}
              className={CONTROL_CLASS}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection
        letter="C"
        title="Tipos de ingresso"
        description="Pelo menos um tipo activo para publicar. Preço 0 = gratuito (inscrição). A soma das quantidades não pode exceder a lotação."
      >
        {err("ticketTypes") && <p className="mb-3 text-sm font-medium text-destructive">{err("ticketTypes")}</p>}
        <div className="space-y-3">
          {rows.map((row, index) => {
            const termsLocked = typesLocked || (row.id !== null && locked.has(row.id));
            const sold = soldOf(row.id);
            const key = `ticketTypes.${index}`;
            return (
              <div key={row.key} className="space-y-3 rounded-xl border p-3">
                <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
                  <FormField id={`${row.key}-name`} label="Nome" error={err(`${key}.name`)}>
                    <input
                      id={`${row.key}-name`}
                      value={row.name}
                      maxLength={60}
                      placeholder="Ex.: Normal, Associado, Criança, VIP"
                      disabled={termsLocked}
                      onChange={(e) => updateRow(row.key, { name: e.target.value })}
                      aria-invalid={err(`${key}.name`) ? true : undefined}
                      className={CONTROL_CLASS}
                    />
                  </FormField>
                  <FormField
                    id={`${row.key}-price`}
                    label="Preço (Kz)"
                    error={err(`${key}.price`)}
                    hint={toNumber(row.price) === 0 ? "Gratuito" : undefined}
                  >
                    <input
                      id={`${row.key}-price`}
                      inputMode="decimal"
                      value={row.price}
                      disabled={termsLocked}
                      onChange={(e) => updateRow(row.key, { price: e.target.value })}
                      aria-invalid={err(`${key}.price`) ? true : undefined}
                      className={CONTROL_CLASS}
                    />
                  </FormField>
                  <FormField id={`${row.key}-qty`} label="Quantidade" error={err(`${key}.quantity`)} hint="Vazio = sem limite">
                    <input
                      id={`${row.key}-qty`}
                      inputMode="numeric"
                      value={row.quantity}
                      disabled={typesLocked}
                      onChange={(e) => updateRow(row.key, { quantity: e.target.value })}
                      aria-invalid={err(`${key}.quantity`) ? true : undefined}
                      className={CONTROL_CLASS}
                    />
                  </FormField>
                  <div className="flex items-end pb-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-lg"
                      aria-label={`Remover o tipo ${row.name || index + 1}`}
                      disabled={typesLocked || sold > 0}
                      title={sold > 0 ? "Tem vendas: desactive-o em vez de o remover" : undefined}
                      onClick={() => setRows((current) => current.filter((r) => r.key !== row.key))}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                  <Check label="Exclusivo para associados" checked={row.membersOnly} disabled={termsLocked} onChange={(v) => updateRow(row.key, { membersOnly: v })} />
                  <Check
                    label="Exige quotas em dia"
                    checked={row.requiresDuesUpToDate}
                    disabled={termsLocked}
                    onChange={(v) => updateRow(row.key, { requiresDuesUpToDate: v })}
                  />
                  <Check label="Activo (à venda)" checked={row.active} disabled={typesLocked} onChange={(v) => updateRow(row.key, { active: v })} />
                  {sold > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {sold} vendido{sold === 1 ? "" : "s"} ou reservado{sold === 1 ? "" : "s"} — nome, preço e condições fixos
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {!typesLocked && (
          <Button type="button" variant="outline" className="mt-3 h-9 rounded-full px-4" onClick={() => setRows((r) => [...r, newRow()])}>
            <PlusIcon /> Acrescentar tipo
          </Button>
        )}
      </FormSection>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button
          type="button"
          variant="ghost"
          className="h-10 rounded-full px-5"
          onClick={() => router.push(activity ? ROUTES.activities.detail(activity.id) : ROUTES.activities.list)}
          disabled={isSaving}
        >
          Cancelar
        </Button>
        {isEdit ? (
          <Button type="submit" className="h-10 rounded-full px-5" disabled={isSaving || mode === "READ_ONLY"}>
            {isSaving ? "A guardar…" : "Guardar alterações"}
          </Button>
        ) : (
          <>
            <label className="mr-auto flex items-center gap-2 text-sm sm:mr-0">
              <input type="checkbox" checked={notifyMembers} onChange={(e) => setNotifyMembers(e.target.checked)} className="size-4 accent-primary" />
              Notificar associados ao publicar
            </label>
            <Button type="submit" variant="outline" className="h-10 rounded-full px-5" disabled={isSaving}>
              Guardar rascunho
            </Button>
            <Button type="button" className="h-10 rounded-full px-5" disabled={isSaving} onClick={() => submitCreate(true)}>
              {isSaving ? "A guardar…" : "Publicar"}
            </Button>
          </>
        )}
      </div>
    </form>
  );
}

function DateTimeField({
  id,
  label,
  value,
  onChange,
  disabled,
  error,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  error?: string;
  hint?: string;
}) {
  return (
    <FormField id={id} label={label} error={error} hint={hint}>
      <input
        id={id}
        type="datetime-local"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { error, hint: Boolean(hint) })}
        className={CONTROL_CLASS}
      />
    </FormField>
  );
}

function Check({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className={cn("flex items-center gap-2", disabled && "opacity-60")}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-primary" />
      {label}
    </label>
  );
}
