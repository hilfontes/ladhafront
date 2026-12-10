import { BadgeCheckIcon, CircleAlertIcon, ShieldXIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { Suspense } from "react";

import { CONTROL_CLASS } from "@/components/forms/FormField";
import { Skeleton } from "@/components/ui/skeleton";
import { calendarDateLabel, RECEIPT_STATUS_LABEL } from "@/features/payments/constants";
import { verifyReceiptCode, type VerificationOutcome } from "@/features/payments/queries/get-payments";
import { formatKz } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Verificar recibo",
  description: "Verificação pública da autenticidade de um recibo da LADHA.",
  robots: { index: false },
};

/**
 * UC-12 A3 — Verificação pública (ECR-16). Mostra só o nº, a data, o valor, o
 * estado e as iniciais do pagador. Sem sessão; a API aplica rate limiting.
 */
export default function VerifyReceiptPage({ searchParams }: PageProps<"/verificar-recibo">) {
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col gap-6 px-4 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="rounded-xl px-1.5 py-1 dark:bg-white/95">
          <Image src="/brand/ladha-logo-transparent.png" alt="LADHA" width={250} height={104} preload className="h-16 w-auto" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight">Verificar recibo</h1>
        <p className="text-sm text-muted-foreground">
          Introduza o código de verificação de 8 caracteres impresso no recibo (junto ao QR code).
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
        <Verification searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Verification({ searchParams }: Pick<PageProps<"/verificar-recibo">, "searchParams">) {
  await connection();
  const raw = (await searchParams).codigo;
  const code = typeof raw === "string" ? raw.trim().slice(0, 20) : "";
  let outcome: VerificationOutcome | null = null;
  if (code) {
    try {
      outcome = await verifyReceiptCode(code);
    } catch {
      outcome = null;
    }
  }

  return (
    <div className="space-y-4">
      <form method="get" className="flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Código de verificação</span>
          <input
            name="codigo"
            defaultValue={code}
            required
            maxLength={20}
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="Ex.: K7QX2M9P"
            className={cn(CONTROL_CLASS, "font-mono tracking-widest uppercase")}
          />
        </label>
        <button type="submit" className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">
          Verificar
        </button>
      </form>
      {code && <Result outcome={outcome} />}
    </div>
  );
}

function Result({ outcome }: { outcome: VerificationOutcome | null }) {
  if (!outcome) {
    return <Message icon={CircleAlertIcon} tone="warn" title="Serviço indisponível" text="Tente novamente mais tarde." />;
  }
  if (outcome.kind === "rate-limited") {
    return (
      <Message
        icon={CircleAlertIcon}
        tone="warn"
        title="Demasiadas tentativas"
        text="Aguarde um minuto antes de verificar outro código."
      />
    );
  }
  if (outcome.kind === "not-found") {
    return (
      <Message
        icon={ShieldXIcon}
        tone="bad"
        title="Recibo não encontrado"
        text="Confirme o código. Um recibo só existe depois de o pagamento ser confirmado pela LADHA."
      />
    );
  }
  const { receipt } = outcome;
  const valid = receipt.status === "VALID";
  return (
    <section
      className={cn(
        "space-y-3 rounded-2xl border p-5 shadow-xs",
        valid ? "border-success/40 bg-success/5" : "border-brand-red/40 bg-brand-red/5",
      )}
    >
      <p className={cn("flex items-center gap-2 text-lg font-bold", valid ? "text-success" : "text-brand-red")}>
        {valid ? <BadgeCheckIcon className="size-6" /> : <ShieldXIcon className="size-6" />}
        {valid ? "Recibo válido" : `Recibo ${RECEIPT_STATUS_LABEL[receipt.status].toLowerCase()}`}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        <dt className="text-muted-foreground">Nº</dt>
        <dd className="font-mono font-semibold">{receipt.number}</dd>
        <dt className="text-muted-foreground">Data</dt>
        <dd>{calendarDateLabel(receipt.issuedOn)}</dd>
        <dt className="text-muted-foreground">Valor total</dt>
        <dd className="font-semibold">{formatKz(receipt.total)}</dd>
        <dt className="text-muted-foreground">Pagador</dt>
        <dd>{receipt.payerInitials}</dd>
      </dl>
    </section>
  );
}

function Message({
  icon: Icon,
  tone,
  title,
  text,
}: {
  icon: typeof ShieldXIcon;
  tone: "warn" | "bad";
  title: string;
  text: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex gap-3 rounded-2xl border p-4 text-sm",
        tone === "bad" ? "border-brand-red/30 bg-brand-red/5" : "border-warning/30 bg-warning/5",
      )}
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", tone === "bad" ? "text-brand-red" : "text-warning")} />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}
