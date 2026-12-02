"use client";

import { ArrowRightIcon, ChevronDownIcon, CircleAlertIcon, ReceiptTextIcon } from "lucide-react";
import Link from "next/link";
import { Fragment, useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { ROUTES } from "@/constants/routes";
import { formatKz, formatLongDate, formatMemberNumber, formatTime, initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { calendarDateLabel, methodLabel } from "../constants";
import type { Payment } from "../schemas/payment.schema";
import { avatarTone, groupPaymentsByDay, paymentTypeLabel } from "../utils/payment-display";
import { BatchConfirmDialog } from "./BatchConfirmDialog";
import { PaymentMethodIcon } from "./PaymentMethodIcon";
import { PaymentStatusBadge } from "./PaymentStatusBadge";

interface PaymentsTableProps {
  payments: Payment[];
  /** Fila "Por confirmar": selecção e confirmação em lote (UC-10 A3). */
  batchConfirm?: boolean;
}

const COLUMN_COUNT = 8;

export function PaymentsTable({ payments, batchConfirm = false }: PaymentsTableProps) {
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());

  const groups = groupPaymentsByDay(payments);
  // UC-10 A3: só pendentes sem a flag "possível duplicado".
  const selectable = batchConfirm ? payments.filter((p) => p.status === "PENDING" && !p.possibleDuplicate) : [];
  const selected = selectable.filter((p) => selectedIds.has(p.id));

  const toggle = (setter: typeof setExpandedIds, id: string) =>
    setter((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allSelected = selectable.length > 0 && selected.length === selectable.length;

  return (
    <div className="space-y-3">
      {selected.length > 0 && (
        <BatchConfirmDialog payments={selected} onDone={() => setSelectedIds(new Set())} />
      )}

      <div className="overflow-x-auto rounded-2xl border bg-card shadow-xs">
        <table className="w-full min-w-[960px] border-collapse text-sm">
          <thead>
            <tr className="border-b bg-muted/60 text-left text-xs font-semibold text-muted-foreground">
              <th scope="col" className="w-20 py-3 pr-1 pl-4">
                {batchConfirm ? (
                  <Checkbox
                    aria-label="Seleccionar todos os pagamentos que podem ser confirmados em lote"
                    checked={allSelected}
                    disabled={selectable.length === 0}
                    onCheckedChange={(checked) =>
                      setSelectedIds(checked ? new Set(selectable.map((p) => p.id)) : new Set())
                    }
                  />
                ) : (
                  <span className="sr-only">Detalhe</span>
                )}
              </th>
              <th scope="col" className="py-3 pr-3">Pagador</th>
              <th scope="col" className="py-3 pr-3">Tipo</th>
              <th scope="col" className="py-3 pr-3">Descrição</th>
              <th scope="col" className="py-3 pr-3">Método</th>
              <th scope="col" className="py-3 pr-3 text-right">Valor</th>
              <th scope="col" className="py-3 pr-3">Estado</th>
              <th scope="col" className="py-3 pr-4">Recibo</th>
            </tr>
          </thead>

          {groups.map((group) => (
            <tbody key={group.dayKey}>
              <tr>
                <th
                  scope="colgroup"
                  colSpan={COLUMN_COUNT}
                  className="border-b bg-background/60 px-4 pt-4 pb-2 text-left text-xs font-semibold text-muted-foreground"
                >
                  {formatLongDate(group.sampleIso)}
                </th>
              </tr>

              {group.payments.map((payment) => {
                const isExpanded = expandedIds.has(payment.id);
                const detailsId = `payment-details-${payment.id}`;
                const canSelect = selectable.includes(payment);
                return (
                  <Fragment key={payment.id}>
                    <tr className={cn("border-b transition-colors hover:bg-muted/40", isExpanded && "bg-muted/30")}>
                      <td className="py-3 pr-1 pl-4">
                        <div className="flex items-center gap-1.5">
                          {batchConfirm && (
                            <Checkbox
                              aria-label={`Seleccionar pagamento de ${payment.payer.name}`}
                              checked={selectedIds.has(payment.id)}
                              disabled={!canSelect}
                              title={payment.possibleDuplicate ? "Possível duplicado: confirme individualmente" : undefined}
                              onCheckedChange={() => toggle(setSelectedIds, payment.id)}
                            />
                          )}
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-controls={detailsId}
                            aria-label={isExpanded ? "Esconder detalhe" : "Ver detalhe"}
                            onClick={() => toggle(setExpandedIds, payment.id)}
                            className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            <ChevronDownIcon className={cn("size-4 transition-transform", isExpanded && "rotate-180")} />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <PayerCell payment={payment} />
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-medium">{paymentTypeLabel(payment.lineTypes)}</p>
                        <p className="text-xs text-muted-foreground">{formatTime(payment.submittedAt)}</p>
                      </td>
                      <td className="max-w-64 py-3 pr-3">
                        <Link
                          href={ROUTES.payments.detail(payment.id)}
                          className="block truncate font-medium hover:text-primary hover:underline"
                          title={payment.description}
                        >
                          {payment.description}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {payment.origin === "MEMBER" ? "Submetido pelo associado" : "Lançado pela administração"}
                        </p>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2">
                          <PaymentMethodIcon method={payment.method} />
                          <span className="whitespace-nowrap">
                            {payment.awaitingProof ? "A aguardar comprovativo" : methodLabel(payment.method)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-right">
                        <AmountCell payment={payment} />
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-1.5">
                          <PaymentStatusBadge
                            status={payment.status}
                            awaitingProof={payment.awaitingProof}
                            donation={payment.donation !== null}
                          />
                          {payment.possibleDuplicate && (
                            <CircleAlertIcon className="size-4 text-warning" aria-label="Possível duplicado" />
                          )}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        {payment.receipt ? (
                          <a
                            href={ROUTES.receipts.pdf(payment.receipt.id)}
                            target="_blank"
                            rel="noreferrer"
                            className={cn(
                              "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold whitespace-nowrap hover:underline",
                              payment.receipt.status === "VALID"
                                ? "bg-accent text-accent-foreground"
                                : "bg-brand-red/10 text-brand-red line-through",
                            )}
                          >
                            <ReceiptTextIcon className="size-3.5" />
                            {payment.receipt.number}
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground" title="O recibo é emitido após a confirmação">
                            —
                          </span>
                        )}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr id={detailsId} className="border-b bg-muted/30">
                        <td />
                        <td colSpan={COLUMN_COUNT - 1} className="pr-4 pb-4">
                          <PaymentDetails payment={payment} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}

function PayerCell({ payment }: { payment: Payment }) {
  const { payer } = payment;
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold",
          avatarTone(payer.name),
        )}
      >
        {initials(payer.name)}
      </span>
      <div className="min-w-0">
        {payer.memberId ? (
          <Link href={ROUTES.members.detail(payer.memberId)} className="block truncate font-semibold hover:underline">
            {payer.name}
          </Link>
        ) : (
          <p className="truncate font-semibold">{payer.name}</p>
        )}
        <p className="text-xs text-muted-foreground">
          {payer.memberNumber !== null ? `Nº ${formatMemberNumber(payer.memberNumber)}` : "Comprador externo"}
        </p>
      </div>
    </div>
  );
}

function AmountCell({ payment }: { payment: Payment }) {
  const isVoid = ["REJECTED", "CANCELLED", "EXPIRED", "VOIDED"].includes(payment.status);
  return (
    <div>
      <p
        className={cn(
          "font-semibold whitespace-nowrap tabular-nums",
          payment.status === "CONFIRMED" && "text-success",
          isVoid && "text-muted-foreground line-through",
        )}
      >
        {payment.status === "CONFIRMED" && "+"}
        {formatKz(payment.total)}
      </p>
      <p className="text-xs text-muted-foreground">
        {payment.lines.length} linha{payment.lines.length === 1 ? "" : "s"}
      </p>
    </div>
  );
}

function PaymentDetails({ payment }: { payment: Payment }) {
  return (
    <div className="grid gap-4 rounded-xl border bg-card p-4 md:grid-cols-[3fr_2fr]">
      <div>
        <p className="mb-2 text-xs font-semibold text-muted-foreground uppercase">Linhas do pagamento</p>
        <ul className="divide-y">
          {payment.lines.map((line, index) => (
            <li key={index} className="flex justify-between gap-4 py-1.5">
              <span>{line.description}</span>
              <span className="tabular-nums">{formatKz(line.amount)}</span>
            </li>
          ))}
        </ul>
        {payment.discount > 0 && (
          <div className="flex justify-between pt-1.5 text-muted-foreground">
            <span>Desconto</span>
            <span className="tabular-nums">−{formatKz(payment.discount)}</span>
          </div>
        )}
        <div className="mt-1 flex justify-between border-t pt-2 font-semibold">
          <span>Total</span>
          <span className="tabular-nums">{formatKz(payment.total)}</span>
        </div>
      </div>
      <div className="flex flex-col justify-between gap-3">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
          <dt className="text-muted-foreground">Referência</dt>
          <dd className="font-medium">{payment.reference ?? "—"}</dd>
          <dt className="text-muted-foreground">Data do pagamento</dt>
          <dd>{calendarDateLabel(payment.paidAt)}</dd>
          <dt className="text-muted-foreground">Registado em</dt>
          <dd>
            {formatLongDate(payment.submittedAt)}, {formatTime(payment.submittedAt)}
          </dd>
          <dt className="text-muted-foreground">Confirmado em</dt>
          <dd>
            {payment.confirmedAt ? `${formatLongDate(payment.confirmedAt)}, ${formatTime(payment.confirmedAt)}` : "—"}
          </dd>
          {payment.possibleDuplicate && (
            <dd className="col-span-2 mt-1 flex items-center gap-1.5 font-medium text-warning">
              <CircleAlertIcon className="size-3.5" />
              Referência repetida noutro pagamento — verificar antes de confirmar.
            </dd>
          )}
        </dl>
        <Link
          href={ROUTES.payments.detail(payment.id)}
          className="inline-flex items-center gap-1 self-end text-sm font-semibold text-primary hover:underline"
        >
          Abrir pagamento <ArrowRightIcon className="size-4" />
        </Link>
      </div>
    </div>
  );
}
