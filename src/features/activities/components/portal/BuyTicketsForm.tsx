"use client";

import { CircleAlertIcon, MinusIcon, PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { formatKz } from "@/lib/format";
import { cn } from "@/lib/utils";
import { quoteMyTickets, reserveTickets } from "../../actions/portal-ticket-actions";
import type { TicketQuote, TicketTypeOption } from "../../schemas/activity.schema";

interface BuyTicketsFormProps {
  activityId: string;
  ticketTypes: TicketTypeOption[];
  maxPerPurchase: number;
  canBuy: boolean;
  cannotBuyReason: string | null;
  reservationHours: number;
}

/** UC-15 passos 3–5 — escolher as quantidades, ver o total (calculado no backend) e reservar. */
export function BuyTicketsForm({
  activityId,
  ticketTypes,
  maxPerPurchase,
  canBuy,
  cannotBuyReason,
  reservationHours,
}: BuyTicketsFormProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [quote, setQuote] = useState<TicketQuote | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isQuoting, startQuote] = useTransition();
  const [isBuying, startBuy] = useTransition();
  const lastRequest = useRef(0);
  const router = useRouter();

  const count = Object.values(quantities).reduce((sum, q) => sum + q, 0);
  const items = (q: Record<string, number>) =>
    Object.entries(q)
      .filter(([, quantity]) => quantity > 0)
      .map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity }));

  const applyErrors = (fieldErrors: Record<string, string[]>, message: string) => {
    const next = Object.fromEntries(Object.entries(fieldErrors).map(([field, messages]) => [field, messages[0]]));
    if (Object.keys(next).length === 0) next.items = message;
    setErrors(next);
  };

  const change = (typeId: string, delta: number) => {
    const type = ticketTypes.find((t) => t.id === typeId);
    if (!type) return;
    const current = quantities[typeId] ?? 0;
    const limit = Math.min(type.remaining ?? Number.MAX_SAFE_INTEGER, maxPerPurchase - (count - current));
    const value = Math.max(0, Math.min(current + delta, limit));
    if (value === current) return;
    const next = { ...quantities, [typeId]: value };
    setQuantities(next);
    setErrors({});
    const requestId = ++lastRequest.current;
    if (items(next).length === 0) {
      setQuote(null);
      return;
    }
    startQuote(async () => {
      const result = await quoteMyTickets({ activityId, items: items(next) });
      if (requestId !== lastRequest.current) return;
      if (result.error) {
        setQuote(null);
        applyErrors(result.error.fieldErrors, result.error.message);
      } else {
        setQuote(result.data);
      }
    });
  };

  const buy = () => {
    if (!quote) return;
    startBuy(async () => {
      const result = await reserveTickets({ activityId, items: items(quantities), expectedTotal: quote.total });
      if (result.error) {
        applyErrors(result.error.fieldErrors, result.error.message);
        if (Object.keys(result.error.fieldErrors).length === 0) toast.error(result.error.message);
        if (["PAYMENT_QUOTE_CHANGED", "TICKETS_UNAVAILABLE"].includes(result.error.code)) {
          setQuote(null);
          setQuantities({});
          router.refresh();
        }
        return;
      }
      if (result.data.awaitingProof) {
        toast.success("Ingressos reservados. Faça o pagamento e submeta o comprovativo.");
        router.push(ROUTES.portal.payReservation(result.data.paymentId));
      } else {
        toast.success("Pedido enviado — aguarda confirmação da LADHA.");
        router.push(ROUTES.portal.tickets);
      }
    });
  };

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-xs">
      <h2 className="text-lg font-bold">Ingressos</h2>
      {!canBuy && cannotBuyReason && (
        <p role="status" className="flex gap-2 rounded-xl border border-warning/30 bg-warning/5 p-3 text-sm">
          <CircleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" />
          {cannotBuyReason}
        </p>
      )}
      <ul className="divide-y">
        {ticketTypes.map((type) => {
          const quantity = quantities[type.id] ?? 0;
          const disabled = !canBuy || !type.available;
          const error = errors[`items.${type.id}`];
          return (
            <li key={type.id} className={cn("flex items-center justify-between gap-3 py-3", disabled && "opacity-70")}>
              <div className="min-w-0">
                <p className="font-semibold">{type.name}</p>
                <p className="text-sm">
                  {type.price === 0 ? (
                    <span className="font-semibold text-success">Gratuito</span>
                  ) : (
                    <span className="font-semibold tabular-nums">{formatKz(type.price)}</span>
                  )}
                  {type.remaining !== null && type.available && (
                    <span className="text-muted-foreground">
                      {" "}
                      · {type.remaining} disponíve{type.remaining === 1 ? "l" : "is"}
                    </span>
                  )}
                </p>
                {type.unavailableReason && <p className="text-xs text-muted-foreground">{type.unavailableReason}</p>}
                {error && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {error}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2" aria-label={`Quantidade de ${type.name}`}>
                <button
                  type="button"
                  onClick={() => change(type.id, -1)}
                  disabled={disabled || quantity === 0}
                  aria-label={`Menos um ${type.name}`}
                  className="flex size-9 items-center justify-center rounded-full border hover:bg-muted disabled:opacity-40"
                >
                  <MinusIcon className="size-4" />
                </button>
                <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => change(type.id, 1)}
                  disabled={disabled || count >= maxPerPurchase || (type.remaining !== null && quantity >= type.remaining)}
                  aria-label={`Mais um ${type.name}`}
                  className="flex size-9 items-center justify-center rounded-full border hover:bg-muted disabled:opacity-40"
                >
                  <PlusIcon className="size-4" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">
        Máximo de {maxPerPurchase} ingressos por compra. A reserva fica guardada durante {reservationHours} h para pagar e
        submeter o comprovativo.
      </p>
      {errors.items && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {errors.items}
        </p>
      )}
      <div className="flex items-center justify-between gap-3 border-t pt-3">
        <div>
          <p className="text-xs text-muted-foreground">Total a pagar</p>
          <p className="text-xl font-bold tabular-nums">
            {isQuoting ? "…" : quote ? (quote.total === 0 ? "Gratuito" : formatKz(quote.total)) : formatKz(0)}
          </p>
        </div>
        <Button
          className="h-11 rounded-full px-6"
          disabled={!canBuy || !quote || count === 0 || isQuoting || isBuying}
          onClick={buy}
        >
          {isBuying ? "A reservar…" : quote?.total === 0 ? "Pedir ingressos" : "Comprar"}
        </Button>
      </div>
    </section>
  );
}
