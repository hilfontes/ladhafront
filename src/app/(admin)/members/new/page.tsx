import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { PageHeader } from "@/components/layout/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { MemberForm } from "@/features/members/components/MemberForm";
import { nationalityOptions } from "@/features/members/constants";
import { getProvinces } from "@/features/members/queries/members.queries";
import type { Province } from "@/features/members/schemas/member.schema";
import { logger } from "@/lib/logger";

export const metadata: Metadata = {
  title: "Novo associado",
  description: "Registo da ficha de associado (UC-01).",
};

/** UC-01 — Registar Associado (ECR-01). */
export default function NewMemberPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Novo associado"
        description="Ficha de associado — preencha as secções pela ordem da ficha em papel."
      />
      <Suspense fallback={<FormSkeleton />}>
        <NewMemberForm />
      </Suspense>
    </div>
  );
}

async function NewMemberForm() {
  await connection();
  let provinces: Province[];
  try {
    provinces = await getProvinces();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load provinces");
    return <SectionError title="Não foi possível carregar as províncias e municípios." />;
  }
  return <MemberForm provinces={provinces} nationalities={nationalityOptions()} />;
}

function FormSkeleton() {
  return (
    <div className="space-y-6" aria-busy aria-label="A carregar o formulário">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-48 rounded-2xl" />
      ))}
    </div>
  );
}
