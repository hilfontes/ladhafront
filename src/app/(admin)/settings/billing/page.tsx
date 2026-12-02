import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import {
  BankAccountDialog,
  BillingConfigForm,
  DeleteFeeTableButton,
  NewFeeTableDialog,
} from "@/features/settings/components/BillingSettingsForms";
import { Card, SectionSkeleton, UpdatedNote } from "@/features/settings/components/settings-ui";
import { formatIban, monthYear, OCCUPATION_FEE_LABEL } from "@/features/settings/constants";
import { getBillingSettings } from "@/features/settings/queries/settings.queries";
import type { BillingSettings } from "@/features/settings/schemas/settings.schema";
import { formatDateTime, formatKz } from "@/lib/format";
import { logger } from "@/lib/logger";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Jóia e Quotas — Configurações" };

const STATE_LABEL = { CURRENT: "Em vigor", FUTURE: "Futura", PAST: "Anterior" } as const;
const STATE_TONE = {
  CURRENT: "bg-success/10 text-success",
  FUTURE: "bg-primary/10 text-primary",
  PAST: "bg-muted text-muted-foreground",
} as const;

/** UC-06 — ECR-08 Configurações → Jóia e Quotas. */
export default function BillingSettingsPage() {
  return (
    <Suspense fallback={<SectionSkeleton />}>
      <BillingContent />
    </Suspense>
  );
}

async function BillingContent() {
  await connection();
  let data: BillingSettings;
  try {
    data = await getBillingSettings();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load billing settings");
    return <SectionError title="Não foi possível carregar a configuração da jóia e das quotas." />;
  }
  const current = data.feeTables.find((t) => t.state === "CURRENT") ?? null;

  return (
    <div className="space-y-6">
      <Card
        title="Tabela de valores em vigor"
        actions={<NewFeeTableDialog currentMonth={data.currentMonth} current={current} />}
      >
        {current ? (
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Jóia" value={formatKz(current.joiningFee)} />
            {(Object.keys(OCCUPATION_FEE_LABEL) as (keyof typeof OCCUPATION_FEE_LABEL)[]).map((k) => (
              <Stat key={k} label={`Quota — ${OCCUPATION_FEE_LABEL[k]}`} value={formatKz(current.monthlyDue[k])} />
            ))}
            <p className="col-span-full text-xs text-muted-foreground">
              Em vigor desde {monthYear(current.validFrom)} · criada por {current.createdBy}
            </p>
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">Ainda não há tabela em vigor.</p>
        )}
      </Card>

      <Card title="Histórico das tabelas de valores">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Início</th>
                <th className="px-3 py-2">Estado</th>
                <th className="px-3 py-2 text-right">Jóia</th>
                {Object.values(OCCUPATION_FEE_LABEL).map((label) => (
                  <th key={label} className="px-3 py-2 text-right">
                    {label}
                  </th>
                ))}
                <th className="px-3 py-2">Criada</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {data.feeTables.map((t) => (
                <tr key={t.id} className="border-t">
                  <td className="px-3 py-2 font-medium">{monthYear(t.validFrom)}</td>
                  <td className="px-3 py-2">
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", STATE_TONE[t.state])}>
                      {STATE_LABEL[t.state]}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatKz(t.joiningFee)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatKz(t.monthlyDue.WORKER)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatKz(t.monthlyDue.STUDENT)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatKz(t.monthlyDue.OTHER)}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {formatDateTime(t.createdAt)} · {t.createdBy}
                  </td>
                  <td className="px-3 py-2 text-right">{t.state === "FUTURE" && <DeleteFeeTableButton table={t} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Vencimento, periodicidades e métodos">
        <div className="mb-4">
          <UpdatedNote updated={data.updated} />
        </div>
        <BillingConfigForm config={data.config} />
      </Card>

      <Card title="Contas bancárias da LADHA" actions={<BankAccountDialog account={null} />}>
        <ul className="divide-y">
          {data.bankAccounts.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-medium">
                  {a.bank}{" "}
                  {!a.active && (
                    <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">Inactiva</span>
                  )}
                </p>
                <p className="font-mono text-sm">{formatIban(a.iban)}</p>
                <p className="text-xs text-muted-foreground">
                  {a.holder}
                  {a.accountNumber && ` · Conta nº ${a.accountNumber}`} · {a.payments} pagamento
                  {a.payments === 1 ? "" : "s"}
                </p>
              </div>
              <BankAccountDialog account={a} />
            </li>
          ))}
          {data.bankAccounts.length === 0 && <li className="py-3 text-sm text-muted-foreground">Sem contas.</li>}
        </ul>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/50 p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-lg font-bold tabular-nums">{value}</dd>
    </div>
  );
}
