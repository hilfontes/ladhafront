"use client";

import {
  CircleAlertIcon,
  DoorOpenIcon,
  MinusIcon,
  PaperclipIcon,
  PlusIcon,
  SearchIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { CONTROL_CLASS, describedBy, FormField, FormSection } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { type MemberHit, searchMembersForPayment } from "@/features/payments/actions/payment-actions";
import { BANK_METHODS, MAX_PROOF_BYTES, PAYMENT_METHOD_LABEL } from "@/features/payments/constants";
import type { PaymentMethod } from "@/features/payments/schemas/payment.schema";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { firstErrors } from "@/lib/actions/action-result";
import { formatKz, formatMemberNumber } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { findExternalBuyers, quoteTickets, sellTickets } from "../../actions/activity-actions";
import type { ExternalBuyer, SaleOptions, TicketQuote } from "../../schemas/activity.schema";

/** URL do formulário de venda, mantendo a venda à porta e o comprador. */
function sellHref(
  activityId: string,
  options: { doorSale?: boolean; memberId?: string | null; buyer?: "member" } = {},
): string {
  const params = new URLSearchParams();
  if (options.doorSale) params.set("doorSale", "1");
  if (options.memberId) params.set("memberId", options.memberId);
  else if (options.buyer) params.set("buyer", options.buyer);
  const query = params.toString();
  return `/activities/${activityId}/sell${query ? `?${query}` : ""}`;
}

interface SellTicketsFormProps {
  options: SaleOptions;
  /** Pediu-se "Associado" mas ainda não foi escolhido. */
  pickMember: boolean;
  /** Hoje em Luanda (AAAA-MM-DD), calculado no servidor. */
  today: string;
}

/** UC-14 — Vender ingressos (ECR-20): comprador, quantidades e pagamento. */
export function SellTicketsForm({ options, pickMember, today }: SellTicketsFormProps) {
  const { activity } = options;
  const doorSale = options.doorSale;
  const memberId = options.buyer?.memberId ?? null;
  const router = useRouter();

  const [buyerKind, setBuyerKind] = useState<"MEMBER" | "EXTERNAL">(options.buyer || pickMember ? "MEMBER" : "EXTERNAL");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [suggestions, setSuggestions] = useState<ExternalBuyer[]>([]);
  const debouncedPhone = useDebouncedValue(phone, 350);

  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [quoteState, setQuoteState] = useState<{ quote: TicketQuote | null; errors: Record<string, string> }>({
    quote: null,
    errors: {},
  });
  const [isQuoting, startQuote] = useTransition();
  const lastRequest = useRef(0);

  const [method, setMethod] = useState<PaymentMethod>(options.methods.includes("CASH") ? "CASH" : options.methods[0]);
  const [paidAt, setPaidAt] = useState(today);
  const [reference, setReference] = useState("");
  const [accountId, setAccountId] = useState(options.bankAccounts[0]?.id ?? "");
  const [notes, setNotes] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, startSaving] = useTransition();

  // UC-14 A1 — compradores externos já registados com este telefone.
  const phoneDigits = debouncedPhone.replace(/\D/g, "");
  useEffect(() => {
    if (buyerKind !== "EXTERNAL" || phoneDigits.length < 3) return;
    let cancelled = false;
    void findExternalBuyers(phoneDigits).then((found) => {
      if (!cancelled) setSuggestions(found);
    });
    return () => {
      cancelled = true;
    };
  }, [phoneDigits, buyerKind]);
  const visibleSuggestions =
    buyerKind === "EXTERNAL" && phone.replace(/\D/g, "").length >= 3
      ? suggestions.filter((s) => s.name !== name || s.phone !== phone)
      : [];

  const changeQuantity = (ticketTypeId: string, quantity: number) => {
    const next = { ...quantities, [ticketTypeId]: Math.max(0, quantity) };
    setQuantities(next);
    const items = Object.entries(next)
      .filter(([, q]) => q > 0)
      .map(([id, q]) => ({ ticketTypeId: id, quantity: q }));
    const requestId = ++lastRequest.current;
    if (items.length === 0) {
      setQuoteState({ quote: null, errors: {} });
      return;
    }
    startQuote(async () => {
      const response = await quoteTickets({ activityId: activity.id, items, memberId, doorSale });
      if (requestId !== lastRequest.current) return;
      if (response.error) {
        const fieldErrors = firstErrors(response.error);
        if (Object.keys(fieldErrors).length === 0) fieldErrors.items = response.error.message;
        setQuoteState({ quote: null, errors: fieldErrors });
      } else {
        setQuoteState({ quote: response.data, errors: {} });
      }
    });
  };

  const quote = quoteState.quote;
  const paid = (quote?.total ?? 0) > 0;
  const needsAccount = paid && BANK_METHODS.includes(method);
  const allErrors = { ...quoteState.errors, ...errors };
  const count = Object.values(quantities).reduce((a, b) => a + b, 0);

  const submit = (confirmNow: boolean) => {
    const local: Record<string, string> = {};
    if (!quote) local.items = quoteState.errors.items ?? "Escolha pelo menos um ingresso.";
    if (buyerKind === "EXTERNAL") {
      if (name.trim().length < 3) local["buyer.name"] = "Indique o nome do comprador.";
      if (phone.replace(/\D/g, "").length < 9) local["buyer.phone"] = "Indique o telefone (9 dígitos).";
    }
    if (paid) {
      if (method !== "CASH" && !reference.trim()) local.reference = "Indique a referência ou o nº do comprovativo.";
      if (needsAccount && !accountId) local.destinationAccountId = "Indique a conta da LADHA onde o valor entrou.";
      if (!paidAt || paidAt > today) local.paidAt = "A data do pagamento não pode ser futura.";
      if (proof && proof.size > MAX_PROOF_BYTES) local.proof = "O comprovativo não pode ter mais de 5 MB.";
    }
    setErrors(local);
    if (Object.keys(local).length > 0 || !quote) return;

    const form = new FormData();
    form.set(
      "data",
      JSON.stringify({
        activityId: activity.id,
        items: quote.lines.map((line) => ({ ticketTypeId: line.ticketTypeId, quantity: line.quantity })),
        memberId: buyerKind === "MEMBER" ? memberId : null,
        doorSale,
        buyer:
          buyerKind === "EXTERNAL" ? { name: name.trim(), phone: phone.trim(), email: email.trim() || null } : null,
        method: paid ? method : null,
        paidAt: paid ? paidAt : null,
        reference: paid ? reference.trim() || null : null,
        destinationAccountId: needsAccount ? accountId : null,
        notes: notes.trim() || null,
        expectedTotal: quote.total,
        confirmNow,
      }),
    );
    if (paid && proof) form.set("proof", proof);

    startSaving(async () => {
      const result = await sellTickets(form);
      if (result.error) {
        const fields = firstErrors(result.error);
        setErrors(fields);
        const availability = ["TICKETS_UNAVAILABLE", "PAYMENT_QUOTE_CHANGED"].includes(result.error.code);
        if (Object.keys(fields).length === 0 || availability) toast.error(result.error.message, { duration: 8_000 });
        if (availability || Object.keys(fields).some((f) => f.startsWith("items"))) router.refresh();
        return;
      }
      if (result.data.warning) toast.warning(result.data.warning, { duration: 10_000 });
      toast.success(
        result.data.status === "CONFIRMED"
          ? "Venda registada e confirmada — ingressos emitidos."
          : "Venda registada. Os lugares ficam reservados até à confirmação (UC-10).",
      );
      router.push(ROUTES.payments.detail(result.data.id));
    });
  };

  if (options.cannotSellReason) {
    return (
      <p role="alert" className="flex gap-2 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm">
        <CircleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" />
        {options.cannotSellReason}
      </p>
    );
  }

  const pickingMember = buyerKind === "MEMBER" && !options.buyer;

  return (
    <form
      className="space-y-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(false);
      }}
    >
      {doorSale && (
        <p role="status" className="flex gap-2 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm">
          <DoorOpenIcon className="mt-0.5 size-4 shrink-0 text-warning" />
          Venda à porta: as vendas desta actividade estão encerradas. Só o Super Admin deve usar esta opção
          (ainda não verificado — UC-A01).
        </p>
      )}

      <FormSection letter="1" title="Comprador">
        <div className="mb-4 inline-flex rounded-full border p-1" role="radiogroup" aria-label="Tipo de comprador">
          <BuyerToggle
            active={buyerKind === "MEMBER"}
            onClick={() => setBuyerKind("MEMBER")}
            icon={<UsersIcon className="size-4" />}
            label="Associado"
          />
          <BuyerToggle
            active={buyerKind === "EXTERNAL"}
            onClick={() => {
              if (options.buyer) router.push(sellHref(activity.id, { doorSale }));
              else setBuyerKind("EXTERNAL");
            }}
            icon={<UserIcon className="size-4" />}
            label="Externo"
          />
        </div>

        {buyerKind === "MEMBER" &&
          (options.buyer ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/40 p-3">
              <div>
                <p className="font-semibold">{options.buyer.fullName}</p>
                <p className="text-sm text-muted-foreground">
                  Nº {formatMemberNumber(options.buyer.memberNumber)} · {formatPhone(options.buyer.phone)} ·{" "}
                  {options.buyer.status === "ACTIVE" ? "Activo" : options.buyer.status === "SUSPENDED" ? "Suspenso" : "Inactivo"} ·{" "}
                  {options.buyer.duesUpToDate ? "Quotas em dia" : "Quotas em atraso"}
                </p>
              </div>
              <Link
                href={sellHref(activity.id, { doorSale, buyer: "member" })}
                className="text-sm font-medium text-primary hover:underline"
              >
                Escolher outro associado
              </Link>
            </div>
          ) : (
            <BuyerMemberPicker activityId={activity.id} doorSale={doorSale} />
          ))}

        {buyerKind === "EXTERNAL" && (
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="buyer-phone" label="Telefone" required error={allErrors["buyer.phone"]}>
              <input
                id="buyer-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                placeholder="923 000 000"
                onChange={(e) => setPhone(e.target.value)}
                aria-invalid={allErrors["buyer.phone"] ? true : undefined}
                className={CONTROL_CLASS}
              />
            </FormField>
            <FormField id="buyer-name" label="Nome" required error={allErrors["buyer.name"]}>
              <input
                id="buyer-name"
                value={name}
                maxLength={150}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={allErrors["buyer.name"] ? true : undefined}
                className={CONTROL_CLASS}
              />
            </FormField>
            <FormField id="buyer-email" label="Email" error={allErrors["buyer.email"]} hint="Opcional — recebe os ingressos e o recibo">
              <input
                id="buyer-email"
                type="email"
                value={email}
                maxLength={254}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={allErrors["buyer.email"] ? true : undefined}
                aria-describedby={describedBy("buyer-email", { error: allErrors["buyer.email"], hint: true })}
                className={CONTROL_CLASS}
              />
            </FormField>
            {visibleSuggestions.length > 0 && (
              <div className="sm:col-span-3">
                <p className="mb-1.5 text-xs text-muted-foreground">Compradores já registados com este telefone:</p>
                <div className="flex flex-wrap gap-2">
                  {visibleSuggestions.map((s) => (
                    <button
                      key={`${s.name}-${s.phone}`}
                      type="button"
                      onClick={() => {
                        setName(s.name);
                        setPhone(formatPhone(s.phone));
                        setEmail(s.email ?? "");
                      }}
                      className="rounded-full border px-3 py-1 text-sm hover:bg-muted"
                    >
                      {s.name} · {formatPhone(s.phone)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <p className="text-xs text-muted-foreground sm:col-span-3">A venda a um comprador externo não cria conta nem ficha.</p>
          </div>
        )}
      </FormSection>

      {!pickingMember && (
        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <FormSection
            letter="2"
            title="Ingressos"
            description={`Máximo de ${activity.maxPerPurchase} por compra.${activity.ticketsRemaining !== null ? ` Restam ${activity.ticketsRemaining} lugares.` : ""}`}
          >
            <ul className="space-y-2">
              {options.ticketTypes.map((type) => {
                const quantity = quantities[type.id] ?? 0;
                const error = allErrors[`items.${type.id}`];
                return (
                  <li
                    key={type.id}
                    className={cn("flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3", !type.available && "bg-muted/40")}
                  >
                    <div className="min-w-0">
                      <p className="font-medium">
                        {type.name}{" "}
                        <span className="font-semibold tabular-nums">{type.price === 0 ? "Gratuito" : formatKz(type.price)}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {type.unavailableReason ??
                          [type.remaining !== null ? `Restam ${type.remaining}` : "Sem limite", type.membersOnly && "Só associados", type.requiresDuesUpToDate && "Quotas em dia"]
                            .filter(Boolean)
                            .join(" · ")}
                      </p>
                      {error && (
                        <p role="alert" className="text-xs font-medium text-destructive">
                          {error}
                        </p>
                      )}
                    </div>
                    <Stepper
                      label={type.name}
                      value={quantity}
                      disabled={!type.available}
                      max={Math.min(type.remaining ?? activity.maxPerPurchase, activity.maxPerPurchase)}
                      onChange={(value) => changeQuantity(type.id, value)}
                    />
                  </li>
                );
              })}
            </ul>
            {allErrors.items && <p className="mt-3 text-sm font-medium text-destructive">{allErrors.items}</p>}
          </FormSection>

          <aside className="space-y-3 rounded-2xl border bg-card p-5 shadow-xs lg:sticky lg:top-24 lg:self-start" aria-live="polite">
            <h2 className="font-semibold">Total</h2>
            {quote ? (
              <>
                <ul className="space-y-1 text-sm">
                  {quote.lines.map((line) => (
                    <li key={line.ticketTypeId} className="flex justify-between gap-3">
                      <span>
                        {line.quantity}× {line.ticketTypeName}
                      </span>
                      <span className="tabular-nums">{formatKz(line.amount)}</span>
                    </li>
                  ))}
                </ul>
                <p className="flex justify-between border-t pt-2 text-lg font-bold">
                  <span>{quote.count} ingresso{quote.count === 1 ? "" : "s"}</span>
                  <span className="tabular-nums">{quote.total === 0 ? "Gratuito" : formatKz(quote.total)}</span>
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{count > 0 && isQuoting ? "A calcular…" : "Escolha os ingressos."}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Calculado pela API. Os ingressos (ING AAAA/NNNNNN) são emitidos na confirmação do pagamento.
            </p>
          </aside>
        </div>
      )}

      {!pickingMember && paid && (
        <FormSection letter="3" title="Pagamento" description="Os mesmos dados do registo de pagamentos (UC-08).">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="sell-method" label="Método de pagamento" required error={allErrors.method}>
              <select id="sell-method" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className={CONTROL_CLASS}>
                {options.methods.map((m) => (
                  <option key={m} value={m}>
                    {PAYMENT_METHOD_LABEL[m]}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="sell-date" label="Data do pagamento" required error={allErrors.paidAt}>
              <input
                id="sell-date"
                type="date"
                value={paidAt}
                max={today}
                onChange={(e) => setPaidAt(e.target.value)}
                aria-invalid={allErrors.paidAt ? true : undefined}
                className={CONTROL_CLASS}
              />
            </FormField>
            <FormField
              id="sell-reference"
              label="Referência / nº do comprovativo"
              required={method !== "CASH"}
              error={allErrors.reference}
              hint={method === "CASH" ? "Opcional em numerário" : "Ex.: nº da operação bancária"}
            >
              <input
                id="sell-reference"
                value={reference}
                maxLength={100}
                onChange={(e) => setReference(e.target.value)}
                aria-invalid={allErrors.reference ? true : undefined}
                className={CONTROL_CLASS}
              />
            </FormField>
            {needsAccount && (
              <FormField id="sell-account" label="Conta de destino" required error={allErrors.destinationAccountId}>
                <select
                  id="sell-account"
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  aria-invalid={allErrors.destinationAccountId ? true : undefined}
                  className={CONTROL_CLASS}
                >
                  <option value="">Escolha…</option>
                  {options.bankAccounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.bank} — {account.iban}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
            <FormField id="sell-proof" label="Comprovativo" error={allErrors.proof} hint="PDF, JPG ou PNG até 5 MB (opcional)" className="sm:col-span-2">
              <label htmlFor="sell-proof" className={cn(CONTROL_CLASS, "flex cursor-pointer items-center gap-2 text-muted-foreground")}>
                <PaperclipIcon className="size-4" />
                <span className="truncate">{proof ? proof.name : "Escolher ficheiro…"}</span>
              </label>
              <input
                id="sell-proof"
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                className="sr-only"
                onChange={(e) => setProof(e.target.files?.[0] ?? null)}
              />
            </FormField>
            <FormField id="sell-notes" label="Observações" error={allErrors.notes} className="sm:col-span-2">
              <textarea
                id="sell-notes"
                value={notes}
                rows={2}
                maxLength={500}
                onChange={(e) => setNotes(e.target.value)}
                className={cn(CONTROL_CLASS, "h-auto py-2")}
              />
            </FormField>
          </div>
        </FormSection>
      )}

      {!pickingMember && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {quote && !paid && (
            <p className="mr-auto text-sm text-muted-foreground">Ingressos gratuitos: sem pagamento e sem recibo.</p>
          )}
          <Button type="submit" variant="outline" className="h-10 rounded-full px-5" disabled={isSaving || isQuoting || !quote}>
            {isSaving ? "A registar…" : "Registar (por confirmar)"}
          </Button>
          {options.canConfirmImmediately && (
            <Button type="button" className="h-10 rounded-full px-5" disabled={isSaving || isQuoting || !quote} onClick={() => submit(true)}>
              Registar e confirmar
            </Button>
          )}
        </div>
      )}
    </form>
  );
}

function BuyerToggle({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: ReactNode; label: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
        active ? "bg-primary text-primary-foreground" : "text-foreground/70 hover:bg-muted",
      )}
    >
      {icon} {label}
    </button>
  );
}

function Stepper({
  label,
  value,
  max,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="outline"
        size="icon-lg"
        className="rounded-full"
        aria-label={`Menos ${label}`}
        disabled={disabled || value === 0}
        onClick={() => onChange(value - 1)}
      >
        <MinusIcon />
      </Button>
      <span className="w-8 text-center font-semibold tabular-nums" aria-label={`Quantidade ${label}`}>
        {value}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon-lg"
        className="rounded-full"
        aria-label={`Mais ${label}`}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        <PlusIcon />
      </Button>
    </div>
  );
}

const STATUS: Record<MemberHit["status"], string> = { ACTIVE: "Activo", SUSPENDED: "Suspenso", INACTIVE: "Inactivo" };

/** UC-14 passo 3 — pesquisa do associado comprador (nº, nome ou telefone). */
function BuyerMemberPicker({ activityId, doorSale }: { activityId: string; doorSale: boolean }) {
  const [term, setTerm] = useState("");
  const debounced = useDebouncedValue(term, 300);
  const [hits, setHits] = useState<MemberHit[]>([]);
  const [isSearching, startTransition] = useTransition();
  const query = debounced.trim();

  useEffect(() => {
    if (query.length < 2) return;
    startTransition(async () => {
      setHits(await searchMembersForPayment(query));
    });
  }, [query]);
  const visible = term.trim().length >= 2 ? hits : [];

  return (
    <div className="space-y-3">
      <label className="relative block">
        <span className="sr-only">Pesquisar associado</span>
        <SearchIcon aria-hidden className="pointer-events-none absolute top-3 left-3.5 size-4 text-muted-foreground" />
        <input
          type="search"
          autoFocus
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Nº, nome ou telefone do associado"
          className="h-10 w-full rounded-full border bg-card pr-4 pl-10 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
        />
      </label>
      {visible.length > 0 && (
        <ul className="divide-y rounded-xl border" aria-busy={isSearching}>
          {visible.map((hit) => (
            <li key={hit.id}>
              <Link
                href={sellHref(activityId, { doorSale, memberId: hit.id })}
                className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-muted"
              >
                <span className="font-medium">
                  {hit.fullName} <span className="font-normal text-muted-foreground">· Nº {formatMemberNumber(hit.memberNumber)}</span>
                </span>
                <span className="text-xs text-muted-foreground">{STATUS[hit.status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {query.length >= 2 && !isSearching && visible.length === 0 && (
        <p className="text-sm text-muted-foreground">Nenhum associado encontrado.</p>
      )}
    </div>
  );
}
