import { ShieldOffIcon } from "lucide-react";
import { connection } from "next/server";
import { z } from "zod";

import { apiGet } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";
import { EndExemptionButton } from "./EndExemptionButton";

const meSchema = z.object({
  id: z.string(),
  role: z.string(),
  twoFactorExempt: z
    .object({ until: z.string(), reason: z.string().nullable(), grantedBy: z.string().nullable() })
    .nullable()
    .optional(),
});

/**
 * Aviso enquanto a conta do administrador com sessão estiver isenta do 2FA
 * (entra só com a password). Sem sessão ou sem isenção, não mostra nada.
 */
export async function TwoFactorExemptionBanner() {
  await connection();
  let me: z.infer<typeof meSchema>;
  try {
    me = await apiGet("/auth/admin/me", meSchema);
  } catch {
    return null;
  }
  const exempt = me.twoFactorExempt;
  if (!exempt) return null;
  return (
    <div role="status" className="border-b border-warning/30 bg-warning/10">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 text-sm sm:px-6">
        <p className="flex min-w-0 flex-1 items-start gap-2">
          <ShieldOffIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
          <span>
            <strong>A sua conta está sem 2FA até {formatDateTime(exempt.until)}</strong>: entra só com a password.
            {exempt.reason && <span className="text-muted-foreground"> Motivo: {exempt.reason}.</span>}
          </span>
        </p>
        {me.role === "SUPER_ADMIN" && <EndExemptionButton adminId={me.id} />}
      </div>
    </div>
  );
}
