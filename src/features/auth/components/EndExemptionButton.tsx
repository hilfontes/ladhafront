"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { revokeTwoFactorExemption } from "@/features/settings/actions/settings-actions";

/** Termina já a isenção do 2FA da própria conta (Super Admin). */
export function EndExemptionButton({ adminId }: { adminId: string }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await revokeTwoFactorExemption(adminId);
          if (result.error) {
            toast.error(result.error.message);
            return;
          }
          toast.success("Isenção terminada: o próximo login volta a pedir o código.");
          router.refresh();
        })
      }
      className="rounded-full border border-warning/40 px-3 py-1 text-xs font-semibold text-warning transition-colors hover:bg-warning/10 disabled:opacity-60"
    >
      {isPending ? "A terminar…" : "Terminar já"}
    </button>
  );
}
