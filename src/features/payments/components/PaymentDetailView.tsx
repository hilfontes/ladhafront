import {
  CalendarDaysIcon,
  CircleAlertIcon,
  ExternalLinkIcon,
  FileTextIcon,
  HourglassIcon,
  ReceiptTextIcon,
  TicketIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ROUTES } from "@/constants/routes";
import { formatDateTime, formatKz, formatLongDate, formatMemberNumber, formatTime } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import {
  calendarDateLabel,
  monthLabel,
  PAYMENT_AUDIT_LABEL,
  methodLabel,
  PAYMENT_ORIGIN_LABEL,
  PERIODICITY_LABEL,
  RECEIPT_STATUS_LABEL,
  REJECTION_REASON_LABEL,
  TICKET_STATUS_LABEL,
} from "../constants";
import type { PaymentDetail } from "../schemas/payment.schema";
import { PaymentReviewActions } from "./PaymentReviewActions";
import { PaymentStatusBadge } from "./PaymentStatusBadge";
import { ReceiptActions } from "./ReceiptActions";
import { RefundActions } from "./RefundActions";
import { TicketActions } from "./TicketActions";

const dateTime = (iso: string) => `${formatLongDate(iso)}, ${formatTime(iso)}`;

/** ECR-12a — detalhe do pagamento com comprovativo, acções e histórico. */
export function PaymentDetailView({ payment, today }: { payment: PaymentDetail; today: string }) {
  const { payer } = payment;
  const hasIssuedTickets = payment.tickets.some((ticket) => ticket.status === "ISSUED");
  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-card p-5 shadow-xs">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <PaymentStatusBadge
              status={payment.status}
              awaitingProof={payment.awaitingProof}
              donation={payment.donation !== null}
            />
            <span className="text-xs text-muted-foreground">
              {PAYMENT_ORIGIN_LABEL[payment.origin]} · submetido em {dateTime(payment.submittedAt)}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{payment.description}</h1>
          <p className="text-3xl font-bold tabular-nums">{formatKz(payment.total)}</p>
          {payment.activity && (
            <Link
              href={ROUTES.activities.detail(payment.activity.id)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <CalendarDaysIcon className="size-4" /> {payment.activity.title}
            </Link>
          )}
          {payment.possibleDuplicate && (
            <p className="flex items-center gap-1.5 text-sm font-medium text-warning">
              <CircleAlertIcon className="size-4" /> Possível duplicado: a referência já existe noutro pagamento.
            </p>
          )}
        </div>
        <div className="space-y-3">
          <PaymentReviewActions payment={payment} />
          {payment.permissions.canRefund && <RefundActions payment={payment} today={today} />}
        </div>
      </section>

      {payment.awaitingProof && (
        <p className="flex gap-2 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm">
          <HourglassIcon className="mt-0.5 size-4 shrink-0 text-warning" />
          <span>
            Reserva à espera do comprovativo do associado
            {payment.reservationExpiresAt && ` — expira a ${formatDateTime(payment.reservationExpiresAt)}`}. Só pode ser
            confirmada depois de o comprovativo chegar; sem ele, a reserva expira e os lugares são libertados.
          </span>
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-6">
          <Card title="Linhas do pagamento">
            <ul className="divide-y text-sm">
              {payment.lines.map((line, index) => (
                <li key={index} className="flex justify-between gap-4 py-2">
                  <span>{line.description}</span>
                  <span className="tabular-nums">{formatKz(line.amount)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1 border-t pt-2 text-sm">
              {payment.discount > 0 && (
                <>
                  <Row label="Subtotal">{formatKz(payment.subtotal)}</Row>
                  <Row label={`Desconto ${payment.periodicity ? PERIODICITY_LABEL[payment.periodicity].toLowerCase() : ""}`}>
                    −{formatKz(payment.discount)}
                  </Row>
                </>
              )}
              <Row label="Total" strong>
                {formatKz(payment.total)}
              </Row>
            </dl>
          </Card>

          <Card title="Comprovativo">
            <ProofViewer payment={payment} />
          </Card>

          <Card title="Histórico">
            <ol className="space-y-3 text-sm">
              {payment.history.map((entry) => (
                <li key={entry.id} className="flex gap-3">
                  <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                  <div>
                    <p className="font-medium">{PAYMENT_AUDIT_LABEL[entry.action] ?? entry.action}</p>
                    <p className="text-xs text-muted-foreground">
                      {dateTime(entry.occurredAt)} · {entry.actorName}
                    </p>
                    <HistoryDetails details={entry.details} />
                  </div>
                </li>
              ))}
              {payment.history.length === 0 && <li className="text-muted-foreground">Sem registos.</li>}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          {payment.tickets.length > 0 && (
            <Card title="Ingressos">
              <ul className="divide-y text-sm">
                {payment.tickets.map((ticket) => (
                  <li key={ticket.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="flex items-center gap-2">
                      <TicketIcon className="size-4 text-primary" />
                      <span className={cn("font-mono font-semibold", ticket.status !== "ISSUED" && "line-through")}>
                        {ticket.number}
                      </span>
                      <span className="text-muted-foreground">{ticket.ticketTypeName}</span>
                    </span>
                    <span className="text-right">
                      <span className="block tabular-nums">
                        {ticket.price === 0 ? "Gratuito" : formatKz(ticket.price)}
                      </span>
                      <span
                        className={cn(
                          "text-xs font-semibold",
                          ticket.status === "ISSUED" ? "text-success" : "text-muted-foreground",
                        )}
                      >
                        {TICKET_STATUS_LABEL[ticket.status]}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              {hasIssuedTickets && <TicketActions pdfUrl={ROUTES.tickets.pdf(payment.id)} className="mt-3" />}
            </Card>
          )}

          {payment.receipt && (
            <Card title="Recibo">
              <p className="flex items-center gap-2 font-mono text-lg font-semibold">
                <ReceiptTextIcon className="size-5 text-primary" />
                <span className={cn(payment.receipt.status !== "VALID" && "line-through")}>{payment.receipt.number}</span>
                <span
                  className={cn(
                    "font-sans text-xs font-semibold",
                    payment.receipt.status === "VALID" ? "text-success" : "text-brand-red",
                  )}
                >
                  {RECEIPT_STATUS_LABEL[payment.receipt.status]}
                </span>
              </p>
              <ReceiptActions
                pdfUrl={ROUTES.receipts.pdf(payment.receipt.id)}
                receiptId={payment.receipt.id}
                className="mt-3"
              />
            </Card>
          )}

          <Card title="Pagador">
            <dl className="space-y-1.5 text-sm">
              <Row label="Nome">
                {payer.memberId ? (
                  <Link href={ROUTES.members.detail(payer.memberId, "dues")} className="hover:underline">
                    {payer.name}
                  </Link>
                ) : (
                  payer.name
                )}
              </Row>
              {payer.memberNumber !== null && <Row label="Nº de associado">{formatMemberNumber(payer.memberNumber)}</Row>}
              {payer.phone && <Row label="Telefone">{formatPhone(payer.phone)}</Row>}
              {payment.payerDues && (
                <>
                  <Row label="Situação">
                    {payment.payerDues.isUpToDate ? (
                      <span className="text-success">Em dia</span>
                    ) : (
                      <span className="text-brand-red">Em atraso · {payment.payerDues.overdueMonths} mês(es)</span>
                    )}
                  </Row>
                  <Row label="Quotas pagas até">{monthLabel(payment.payerDues.paidThrough)}</Row>
                  <Row label="Jóia">
                    {{ PAID: "Paga", PENDING: "Pendente", DUE: "Por pagar" }[payment.payerDues.joiningFee]}
                  </Row>
                </>
              )}
            </dl>
          </Card>

          <Card title="Dados do pagamento">
            <dl className="space-y-1.5 text-sm">
              <Row label="Método">{methodLabel(payment.method)}</Row>
              <Row label="Data do pagamento">{calendarDateLabel(payment.paidAt)}</Row>
              <Row label="Referência">{payment.reference ?? "—"}</Row>
              {payment.destinationAccount && (
                <Row label="Conta de destino">
                  {payment.destinationAccount.bank} — {payment.destinationAccount.iban}
                </Row>
              )}
              {payment.periodicity && <Row label="Periodicidade">{PERIODICITY_LABEL[payment.periodicity]}</Row>}
              <Row label="Registado por">{payment.registeredBy}</Row>
              {payment.confirmedAt && (
                <Row label="Confirmado">
                  {payment.confirmedBy} · {dateTime(payment.confirmedAt)}
                </Row>
              )}
              {payment.notes && <Row label="Observações">{payment.notes}</Row>}
            </dl>
          </Card>

          {payment.rejection && (
            <Notice tone="red" title={`Rejeitado — ${REJECTION_REASON_LABEL[payment.rejection.reason]}`}>
              {payment.rejection.details}
              <span className="block text-xs text-muted-foreground">
                {payment.rejection.by} · {dateTime(payment.rejection.at)}
              </span>
            </Notice>
          )}
          {payment.voiding && (
            <Notice tone="red" title="Pagamento anulado">
              {payment.voiding.reason}
              <span className="block text-xs text-muted-foreground">
                {payment.voiding.by} · {dateTime(payment.voiding.at)}
              </span>
            </Notice>
          )}
          {payment.refundRequest && payment.status === "TO_REFUND" && (
            <Notice tone="red" title="A reembolsar">
              {payment.refundRequest.reason}
              <span className="block text-xs text-muted-foreground">desde {dateTime(payment.refundRequest.at)}</span>
            </Notice>
          )}
          {payment.refund && (
            <Notice tone="muted" title={`Reembolsado em ${calendarDateLabel(payment.refund.date)}`}>
              {methodLabel(payment.refund.method)}
              {payment.refund.reference && ` · ${payment.refund.reference}`}
              {(payment.refund.reason ?? payment.refundRequest?.reason) && (
                <span className="block">{payment.refund.reason ?? payment.refundRequest?.reason}</span>
              )}
              <span className="block text-xs text-muted-foreground">
                {payment.refund.by} · {dateTime(payment.refund.at)}
              </span>
              {payment.refund.hasProof && (
                <a
                  href={ROUTES.tickets.refundProof(payment.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                >
                  <ExternalLinkIcon className="size-4" /> Comprovativo do reembolso
                </a>
              )}
            </Notice>
          )}
          {payment.donation && (
            <Notice tone="muted" title="Valor convertido em donativo">
              {payment.donation.note}
              <span className="block text-xs text-muted-foreground">
                {payment.donation.by} · {dateTime(payment.donation.at)}
              </span>
            </Notice>
          )}
          {payment.expiredAt && (
            <Notice tone="muted" title="Reserva expirada">
              O comprovativo não chegou a tempo e os lugares foram libertados ({dateTime(payment.expiredAt)}).
            </Notice>
          )}
          {payment.cancelledAt && (
            <Notice tone="muted" title="Cancelado pelo associado">
              {dateTime(payment.cancelledAt)}
            </Notice>
          )}
        </div>
      </div>
    </div>
  );
}

function ProofViewer({ payment }: { payment: PaymentDetail }) {
  if (!payment.hasProof) {
    return <p className="text-sm text-muted-foreground">Sem comprovativo anexado.</p>;
  }
  const url = ROUTES.payments.proof(payment.id);
  const isPdf = payment.proofContentType === "application/pdf";
  return (
    <div className="space-y-2">
      {isPdf ? (
        <iframe src={url} title="Comprovativo (PDF)" className="h-[520px] w-full rounded-xl border bg-muted" />
      ) : (
        <a href={url} target="_blank" rel="noreferrer" title="Abrir em tamanho real">
          {/* eslint-disable-next-line @next/next/no-img-element -- ficheiro privado servido por route handler */}
          <img src={url} alt="Comprovativo do pagamento" className="max-h-[520px] w-full rounded-xl border object-contain" />
        </a>
      )}
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
      >
        {isPdf ? <FileTextIcon className="size-4" /> : <ExternalLinkIcon className="size-4" />}
        Abrir / descarregar
      </a>
    </div>
  );
}

function HistoryDetails({ details }: { details: Record<string, unknown> | null }) {
  if (!details) return null;
  const corrections = Array.isArray(details.corrections)
    ? (details.corrections as { field: string; before: string | null; after: string | null }[])
    : [];
  const FIELD: Record<string, string> = {
    paidAt: "Data",
    reference: "Referência",
    destinationAccountId: "Conta de destino",
  };
  const lines: string[] = [];
  if (typeof details.receiptNumber === "string") lines.push(`Recibo ${details.receiptNumber}`);
  for (const c of corrections) lines.push(`${FIELD[c.field] ?? c.field}: ${c.before ?? "—"} → ${c.after ?? "—"}`);
  if (typeof details.details === "string") lines.push(details.details);
  if (typeof details.reason === "string" && details.reason.length > 20) lines.push(details.reason);
  if (lines.length === 0) return null;
  return (
    <ul className="mt-0.5 text-xs text-muted-foreground">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-5 shadow-xs">
      <h2 className="mb-3 text-sm font-semibold text-muted-foreground uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, children, strong }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-4", strong && "font-semibold")}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

function Notice({ tone, title, children }: { tone: "red" | "muted"; title: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4 text-sm",
        tone === "red" ? "border-brand-red/30 bg-brand-red/5" : "bg-muted/50",
      )}
    >
      <p className={cn("mb-1 font-semibold", tone === "red" && "text-brand-red")}>{title}</p>
      <p>{children}</p>
    </div>
  );
}
