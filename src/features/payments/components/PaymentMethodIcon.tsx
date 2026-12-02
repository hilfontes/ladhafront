import {
  ArrowLeftRightIcon,
  BanknoteIcon,
  CreditCardIcon,
  HourglassIcon,
  LandmarkIcon,
  SmartphoneIcon,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { PaymentMethod } from "../schemas/payment.schema";

const METHOD_ICON: Record<PaymentMethod, LucideIcon> = {
  BANK_TRANSFER: ArrowLeftRightIcon,
  BANK_DEPOSIT: LandmarkIcon,
  MULTICAIXA_EXPRESS: SmartphoneIcon,
  POS: CreditCardIcon,
  CASH: BanknoteIcon,
};

/** Ícone redondo do método (a coluna central de ícones do layout de referência). */
export function PaymentMethodIcon({ method, className }: { method: PaymentMethod | null; className?: string }) {
  const Icon = method ? METHOD_ICON[method] : HourglassIcon;
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full border bg-background text-foreground/70",
        className,
      )}
    >
      <Icon className="size-4" />
    </span>
  );
}
