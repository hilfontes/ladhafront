import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { SystemParametersForm } from "@/features/settings/components/SystemParametersForm";
import { SectionSkeleton, UpdatedNote } from "@/features/settings/components/settings-ui";
import { getSystemParameters } from "@/features/settings/queries/settings.queries";
import type { SystemParameters } from "@/features/settings/schemas/settings.schema";
import { logger } from "@/lib/logger";

export const metadata: Metadata = { title: "Parâmetros do sistema — Configurações" };

/** UC-19 — ECR-35 Configurações → Parâmetros do sistema. */
export default function SystemParametersPage() {
  return (
    <Suspense fallback={<SectionSkeleton />}>
      <SystemContent />
    </Suspense>
  );
}

async function SystemContent() {
  await connection();
  let parameters: SystemParameters;
  try {
    parameters = await getSystemParameters();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load system parameters");
    return <SectionError title="Não foi possível carregar os parâmetros do sistema." />;
  }
  return (
    <div className="space-y-3">
      <UpdatedNote updated={parameters.updated} />
      <SystemParametersForm parameters={parameters} />
    </div>
  );
}
