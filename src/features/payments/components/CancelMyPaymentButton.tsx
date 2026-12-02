"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { cancelMyPayment } from "../actions/portal-actions";

/** UC-09 A1 / UC-15 A2 — cancelar a submissão ou a reserva. */
export function CancelMyPaymentButton({
  paymentId,
  confirmMessage = "Cancelar este pagamento? Os meses voltam a ficar em aberto.",
  successMessage = "Pagamento cancelado.",
  label = "Cancelar",
}: {
  paymentId: string;
  confirmMessage?: string;
  successMessage?: string;
  label?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const cancel = () => {
    if (!window.confirm(confirmMessage)) return;
    startTransition(async () => {
      const result = await cancelMyPayment(paymentId);
      if (result.error) {
        toast.error(result.error.message);
        return;
      }
      toast.success(successMessage);
      router.refresh();
    });
  };

  return (
    <button
      type="button"
      onClick={cancel}
      disabled={isPending}
      className="h-9 rounded-full border px-4 text-sm font-medium text-brand-red hover:bg-brand-red/10 disabled:opacity-60"
    >
      {isPending ? "A cancelar…" : label}
    </button>
  );
}
