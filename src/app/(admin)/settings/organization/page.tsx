import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { LogoUploader, OrganizationForm } from "@/features/settings/components/OrganizationForms";
import { Card, Notice, SectionSkeleton, UpdatedNote } from "@/features/settings/components/settings-ui";
import { getOrganization } from "@/features/settings/queries/settings.queries";
import type { Organization } from "@/features/settings/schemas/settings.schema";
import { logger } from "@/lib/logger";

export const metadata: Metadata = { title: "Organização — Configurações" };

/** UC-19 — ECR-33 Configurações → Organização. */
export default function OrganizationPage() {
  return (
    <Suspense fallback={<SectionSkeleton />}>
      <OrganizationContent />
    </Suspense>
  );
}

async function OrganizationContent() {
  await connection();
  let organization: Organization;
  try {
    organization = await getOrganization();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load organization");
    return <SectionError title="Não foi possível carregar os dados da organização." />;
  }
  return (
    <div className="space-y-6">
      <Notice>
        Estes dados aparecem nos recibos, ingressos, fichas, relatórios e emails gerados a partir de agora. Os recibos já
        emitidos não mudam (guardam os dados do momento da emissão).
      </Notice>
      <Card title="Logótipo dos documentos">
        <LogoUploader hasLogo={organization.hasLogo} version={organization.updated?.at ?? "0"} />
      </Card>
      <Card title="Dados da organização">
        <div className="mb-4">
          <UpdatedNote updated={organization.updated} />
        </div>
        <OrganizationForm organization={organization} />
      </Card>
    </div>
  );
}
