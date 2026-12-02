"use client";

import { CalculatorIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { CONTROL_CLASS, describedBy, FormField } from "@/components/forms/FormField";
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
import { firstErrors, type ActionResult } from "@/lib/actions/action-result";
import { cn } from "@/lib/utils";
import {
  createFeeTable,
  deleteFeeTable,
  previewFeeTable,
  saveBankAccount,
  updateBillingConfig,
} from "../actions/settings-actions";
import { formatIban, METHOD_LABEL, monthYear, OCCUPATION_FEE_LABEL, PERIODICITY_LABEL } from "../constants";
import type {
  BankAccountRecord,
  BillingConfig,
  FeeTable,
  FeeTableImpact,
  MethodCode,
} from "../schemas/settings.schema";
import { Toggle } from "./settings-ui";

/** Erros por campo no formulário; os restantes (409, …) em toast. */
export function useSettingsAction() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const run = <T,>(
    fn: () => Promise<ActionResult<T>>,
    onSuccess: (data: T) => void,
  ) =>
    startTransition(async () => {
      const result = await fn();
      if (result.error) {
        const fields = firstErrors(result.error);
        setErrors(fields);
        if (Object.keys(fields).length === 0) toast.error(result.error.message);
        return;
      }
      setErrors({});
      onSuccess(result.data);
      router.refresh();
    });
  return { errors, setErrors, isPending, run };
}

const toNumber = (value: string) => (value.trim() === "" ? NaN : Number(value.replace(",", ".")));

// ─── ECR-08a — Nova tabela de valores ───────────────────────────────────────

export function NewFeeTableDialog({ currentMonth, current }: { currentMonth: string; current: FeeTable | null }) {
  const [open, setOpen] = useState(false);
  const [validFrom, setValidFrom] = useState(currentMonth);
  const [joiningFee, setJoiningFee] = useState(String(current?.joiningFee ?? ""));
  const [dues, setDues] = useState({
    WORKER: String(current?.monthlyDue.WORKER ?? ""),
    STUDENT: String(current?.monthlyDue.STUDENT ?? ""),
    OTHER: String(current?.monthlyDue.OTHER ?? ""),
  });
  const [impact, setImpact] = useState<FeeTableImpact | null>(null);
  const { errors, isPending, run } = useSettingsAction();

  const input = () => ({
    validFrom,
    joiningFee: toNumber(joiningFee),
    monthlyDue: { WORKER: toNumber(dues.WORKER), STUDENT: toNumber(dues.STUDENT), OTHER: toNumber(dues.OTHER) },
  });
  const changed = () => setImpact(null);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setImpact(null);
      }}
    >
      <DialogTrigger
        render={
          <Button className="rounded-full">
            <PlusIcon /> Nova tabela de valores
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nova tabela de valores</DialogTitle>
          <DialogDescription>
            Aplica-se às quotas dos meses a partir do início de vigência. As quotas pagas ou pendentes não mudam de
            valor.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField id="fee-valid-from" label="Início de vigência" required error={errors.validFrom}>
            <input
              id="fee-valid-from"
              type="month"
              min={currentMonth}
              value={validFrom}
              onChange={(e) => {
                setValidFrom(e.target.value);
                changed();
              }}
              aria-invalid={errors.validFrom ? true : undefined}
              className={CONTROL_CLASS}
            />
          </FormField>
          <FormField id="fee-joining" label="Jóia (Kz)" required error={errors.joiningFee}>
            <input
              id="fee-joining"
              inputMode="decimal"
              value={joiningFee}
              onChange={(e) => {
                setJoiningFee(e.target.value);
                changed();
              }}
              aria-invalid={errors.joiningFee ? true : undefined}
              className={CONTROL_CLASS}
            />
          </FormField>
          {(Object.keys(OCCUPATION_FEE_LABEL) as (keyof typeof OCCUPATION_FEE_LABEL)[]).map((key) => (
            <FormField
              key={key}
              id={`fee-due-${key}`}
              label={`Quota mensal — ${OCCUPATION_FEE_LABEL[key]} (Kz)`}
              required
              error={errors[`monthlyDue.${key}`]}
            >
              <input
                id={`fee-due-${key}`}
                inputMode="decimal"
                value={dues[key]}
                onChange={(e) => {
                  setDues((d) => ({ ...d, [key]: e.target.value }));
                  changed();
                }}
                aria-invalid={errors[`monthlyDue.${key}`] ? true : undefined}
                className={CONTROL_CLASS}
              />
            </FormField>
          ))}
          <div className="flex items-end">
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full rounded-xl"
              onClick={() => {
                setDues((d) => ({ WORKER: d.WORKER, STUDENT: d.WORKER, OTHER: d.WORKER }));
                changed();
              }}
            >
              Mesmo valor para todas
            </Button>
          </div>
        </div>
        {impact && (
          <p role="status" className="rounded-xl border border-warning/30 bg-warning/5 p-3 text-sm">
            {impact.message}
          </p>
        )}
        <DialogFooter>
          {impact ? (
            <Button
              disabled={isPending}
              onClick={() =>
                run(
                  () => createFeeTable(input()),
                  () => {
                    toast.success(`Tabela de valores gravada (vigência ${monthYear(validFrom)}).`);
                    setOpen(false);
                  },
                )
              }
            >
              {isPending ? "A gravar…" : "Confirmar"}
            </Button>
          ) : (
            <Button disabled={isPending} onClick={() => run(() => previewFeeTable(input()), setImpact)}>
              <CalculatorIcon /> {isPending ? "A calcular…" : "Ver impacto"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteFeeTableButton({ table }: { table: FeeTable }) {
  const { isPending, run } = useSettingsAction();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-destructive"
      disabled={isPending}
      onClick={() => {
        if (!window.confirm(`Eliminar a tabela com início em ${monthYear(table.validFrom)}? Ainda não está em vigor.`)) {
          return;
        }
        run(
          () => deleteFeeTable(table.id),
          () => toast.success("Tabela futura eliminada."),
        );
      }}
    >
      <Trash2Icon /> Eliminar
    </Button>
  );
}

// ─── ECR-08 — Parâmetros de cobrança ────────────────────────────────────────

export function BillingConfigForm({ config }: { config: BillingConfig }) {
  const [form, setForm] = useState({
    dueDay: String(config.dueDay),
    maxAdvanceMonths: String(config.maxAdvanceMonths),
    customMaxMonths: String(config.customMaxMonths),
    multicaixaExpressNumber: config.multicaixaExpressNumber ?? "",
    paymentInstructions: config.paymentInstructions,
  });
  const [periodicities, setPeriodicities] = useState(
    config.periodicities.map((p) => ({ ...p, discountPercent: String(p.discountPercent) })),
  );
  const [methods, setMethods] = useState<MethodCode[]>(config.activeMethods);
  const [readmission, setReadmission] = useState(config.chargeJoiningFeeOnReadmission);
  const { errors, isPending, run } = useSettingsAction();
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = () =>
    run(
      () =>
        updateBillingConfig({
          dueDay: toNumber(form.dueDay),
          maxAdvanceMonths: toNumber(form.maxAdvanceMonths),
          customMaxMonths: toNumber(form.customMaxMonths),
          periodicities: periodicities.map((p) => ({
            periodicity: p.periodicity,
            months: p.months,
            active: p.active,
            discountPercent: toNumber(p.discountPercent),
          })),
          activeMethods: methods,
          multicaixaExpressNumber: form.multicaixaExpressNumber.trim() || null,
          paymentInstructions: form.paymentInstructions,
          chargeJoiningFeeOnReadmission: readmission,
        }),
      () => toast.success("Parâmetros de cobrança gravados."),
    );

  const numberField = (key: "dueDay" | "maxAdvanceMonths" | "customMaxMonths", label: string, hint: string) => (
    <FormField id={`billing-${key}`} label={label} required error={errors[key]} hint={hint}>
      <input
        id={`billing-${key}`}
        type="number"
        inputMode="numeric"
        value={form[key]}
        onChange={set(key)}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={describedBy(`billing-${key}`, { error: errors[key], hint: true })}
        className={CONTROL_CLASS}
      />
    </FormField>
  );

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        {numberField("dueDay", "Dia de vencimento", "1 a 28: a quota do mês vence neste dia.")}
        {numberField("maxAdvanceMonths", "Antecipação máxima (meses)", "Meses futuros que se podem pagar.")}
        {numberField("customMaxMonths", "Personalizado: máximo de meses", "Só o Administrador; sem desconto.")}
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold">Periodicidades</h3>
        {errors.periodicities && <p className="mb-2 text-xs font-medium text-destructive">{errors.periodicities}</p>}
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Periodicidade</th>
                <th className="px-3 py-2">Meses</th>
                <th className="px-3 py-2">Activa</th>
                <th className="px-3 py-2">Desconto %</th>
              </tr>
            </thead>
            <tbody>
              {periodicities.map((p, i) => (
                <tr key={p.periodicity} className="border-t">
                  <td className="px-3 py-2 font-medium">{PERIODICITY_LABEL[p.periodicity]}</td>
                  <td className="px-3 py-2 tabular-nums">{p.months}</td>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      aria-label={`${PERIODICITY_LABEL[p.periodicity]} activa`}
                      checked={p.active}
                      onChange={(e) =>
                        setPeriodicities((list) => list.map((x, j) => (j === i ? { ...x, active: e.target.checked } : x)))
                      }
                      className="size-4 accent-primary"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      inputMode="decimal"
                      aria-label={`Desconto ${PERIODICITY_LABEL[p.periodicity]}`}
                      value={p.discountPercent}
                      onChange={(e) =>
                        setPeriodicities((list) =>
                          list.map((x, j) => (j === i ? { ...x, discountPercent: e.target.value } : x)),
                        )
                      }
                      aria-invalid={errors[`periodicities.${i}.discountPercent`] ? true : undefined}
                      className={cn(CONTROL_CLASS, "h-9 w-24")}
                    />
                    {errors[`periodicities.${i}.discountPercent`] && (
                      <p className="mt-1 text-xs text-destructive">{errors[`periodicities.${i}.discountPercent`]}</p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          O desconto aplica-se ao total das quotas do pagamento. Desactivar uma periodicidade não afecta os pagamentos
          já submetidos.
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Métodos de pagamento activos</legend>
        <div className="grid gap-1 sm:grid-cols-2">
          {(Object.keys(METHOD_LABEL) as MethodCode[]).map((m) => (
            <label key={m} className="flex items-center gap-2 rounded-lg p-1.5 text-sm hover:bg-muted/50">
              <input
                type="checkbox"
                checked={methods.includes(m)}
                onChange={(e) =>
                  setMethods((list) => (e.target.checked ? [...list, m] : list.filter((x) => x !== m)))
                }
                className="size-4 accent-primary"
              />
              {METHOD_LABEL[m]}
              {m === "CASH" && <span className="text-xs text-muted-foreground">(só na sede, pelo Administrador)</span>}
            </label>
          ))}
        </div>
        {errors.activeMethods && <p className="mt-1 text-xs font-medium text-destructive">{errors.activeMethods}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="billing-mcx"
          label="Nº Multicaixa Express"
          error={errors.multicaixaExpressNumber}
          hint="Telefone associado (opcional)."
        >
          <input
            id="billing-mcx"
            inputMode="tel"
            value={form.multicaixaExpressNumber}
            onChange={set("multicaixaExpressNumber")}
            aria-invalid={errors.multicaixaExpressNumber ? true : undefined}
            className={CONTROL_CLASS}
          />
        </FormField>
        <div className="flex items-end">
          <Toggle
            id="billing-readmission"
            label="Cobrar a jóia na readmissão"
            hint="Por omissão: não."
            checked={readmission}
            onChange={setReadmission}
          />
        </div>
        <FormField
          id="billing-instructions"
          label="Instruções de pagamento"
          required
          error={errors.paymentInstructions}
          hint="Mostradas ao associado no portal (UC-09 e UC-15)."
          className="sm:col-span-2"
        >
          <textarea
            id="billing-instructions"
            rows={4}
            maxLength={2000}
            value={form.paymentInstructions}
            onChange={set("paymentInstructions")}
            aria-invalid={errors.paymentInstructions ? true : undefined}
            className={cn(CONTROL_CLASS, "h-auto py-2")}
          />
        </FormField>
      </div>

      <div className="flex justify-end">
        <Button type="submit" className="h-10 rounded-full px-5" disabled={isPending}>
          {isPending ? "A gravar…" : "Gravar parâmetros"}
        </Button>
      </div>
    </form>
  );
}

// ─── Contas bancárias da LADHA ──────────────────────────────────────────────

export function BankAccountDialog({ account }: { account: BankAccountRecord | null }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    bank: account?.bank ?? "",
    holder: account?.holder ?? "LADHA — Liga dos Amigos de Doentes Hematológicos de Angola",
    iban: account ? formatIban(account.iban) : "AO06 ",
    accountNumber: account?.accountNumber ?? "",
    active: account?.active ?? true,
  });
  const { errors, isPending, run } = useSettingsAction();
  const compact = form.iban.replace(/\s+/g, "").toUpperCase();
  const ibanHint = /^AO06\d{21}$/.test(compact)
    ? "Formato certo (o dígito de controlo é verificado ao gravar)."
    : `AO06 seguido de 21 dígitos (${Math.max(0, compact.length - 4)}/21).`;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          account ? (
            <Button variant="ghost" size="sm">
              <PencilIcon /> Editar
            </Button>
          ) : (
            <Button variant="outline" className="rounded-full">
              <PlusIcon /> Nova conta
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{account ? "Editar conta" : "Nova conta da LADHA"}</DialogTitle>
          <DialogDescription>
            Mostrada ao associado nas instruções de pagamento e usada como conta de destino. As contas nunca se apagam:
            desactive-as.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <FormField id="acc-bank" label="Banco" required error={errors.bank}>
            <input
              id="acc-bank"
              value={form.bank}
              onChange={(e) => setForm((f) => ({ ...f, bank: e.target.value }))}
              aria-invalid={errors.bank ? true : undefined}
              className={CONTROL_CLASS}
            />
          </FormField>
          <FormField id="acc-holder" label="Titular" required error={errors.holder}>
            <input
              id="acc-holder"
              value={form.holder}
              onChange={(e) => setForm((f) => ({ ...f, holder: e.target.value }))}
              aria-invalid={errors.holder ? true : undefined}
              className={CONTROL_CLASS}
            />
          </FormField>
          <FormField id="acc-iban" label="IBAN" required error={errors.iban} hint={ibanHint}>
            <input
              id="acc-iban"
              value={form.iban}
              autoCapitalize="characters"
              onChange={(e) => setForm((f) => ({ ...f, iban: e.target.value }))}
              aria-invalid={errors.iban ? true : undefined}
              aria-describedby={describedBy("acc-iban", { error: errors.iban, hint: true })}
              className={cn(CONTROL_CLASS, "font-mono")}
            />
          </FormField>
          <FormField id="acc-number" label="Nº de conta" error={errors.accountNumber}>
            <input
              id="acc-number"
              inputMode="numeric"
              value={form.accountNumber}
              onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value }))}
              aria-invalid={errors.accountNumber ? true : undefined}
              className={CONTROL_CLASS}
            />
          </FormField>
          <Toggle
            id="acc-active"
            label="Activa"
            hint={errors.active ?? "Contas inactivas deixam de aparecer aos associados."}
            checked={form.active}
            onChange={(active) => setForm((f) => ({ ...f, active }))}
          />
        </div>
        <DialogFooter>
          <Button
            disabled={isPending}
            onClick={() =>
              run(
                () =>
                  saveBankAccount(account?.id ?? null, {
                    bank: form.bank,
                    holder: form.holder,
                    iban: form.iban,
                    accountNumber: form.accountNumber.trim() || null,
                    active: form.active,
                  }),
                () => {
                  toast.success(account ? "Conta alterada." : "Conta acrescentada.");
                  setOpen(false);
                },
              )
            }
          >
            {isPending ? "A gravar…" : "Gravar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
