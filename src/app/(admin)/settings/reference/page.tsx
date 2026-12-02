import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { ProvincesEditor } from "@/features/settings/components/TermsAndReference";
import { Card, SectionSkeleton } from "@/features/settings/components/settings-ui";
import { getReferenceTables } from "@/features/settings/queries/settings.queries";
import type { ReferenceTables } from "@/features/settings/schemas/settings.schema";
import { logger } from "@/lib/logger";

export const metadata: Metadata = { title: "Tabelas de referência — Configurações" };

/** UC-19 — ECR-34 Configurações → Tabelas de referência. */
export default function ReferenceTablesPage() {
  return (
    <Suspense fallback={<SectionSkeleton />}>
      <ReferenceContent />
    </Suspense>
  );
}

async function ReferenceContent() {
  await connection();
  let tables: ReferenceTables;
  try {
    tables = await getReferenceTables();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load reference tables");
    return <SectionError title="Não foi possível carregar as tabelas de referência." />;
  }
  const fixed: Array<{ title: string; items: Array<{ code: string; label: string }> }> = [
    { title: "Categorias de actividade", items: tables.activityCategories },
    { title: "Motivos de rejeição de pagamento", items: tables.rejectionReasons },
    { title: "Graus de parentesco", items: tables.guardianRelationships },
  ];
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div>
          <h2 className="font-semibold">Províncias e municípios</h2>
          <p className="text-sm text-muted-foreground">
            Divisão político-administrativa. Pode acrescentar ou renomear municípios; não se apagam (podem ter
            associados).
          </p>
        </div>
        <ProvincesEditor provinces={tables.provinces} />
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        {fixed.map((list) => (
          <Card key={list.title} title={list.title} actions={<FixedBadge />}>
            <ul className="flex flex-wrap gap-1.5">
              {list.items.map((item) => (
                <li key={item.code} className="rounded-full bg-muted px-2.5 py-1 text-sm">
                  {item.label}
                </li>
              ))}
            </ul>
          </Card>
        ))}
        <Card title="Países / nacionalidades" actions={<FixedBadge />}>
          <p className="text-sm">{tables.countries} países (lista ISO 3166-1).</p>
        </Card>
      </div>
    </div>
  );
}

function FixedBadge() {
  return (
    <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">Lista fixa nesta versão</span>
  );
}
