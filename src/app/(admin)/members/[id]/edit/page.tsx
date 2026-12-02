import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { MemberForm } from "@/features/members/components/MemberForm";
import { nationalityOptions } from "@/features/members/constants";
import { loadMemberOrNotFound } from "@/features/members/queries/load-member";
import { getProvinces } from "@/features/members/queries/members.queries";
import { formatMemberNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Editar associado",
  description: "Edição da ficha de associado (UC-03).",
};

/** UC-03 — Editar Ficha (ECR-04). */
export default function EditMemberPage({ params }: PageProps<"/members/[id]/edit">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <EditMember params={params} />
    </Suspense>
  );
}

async function EditMember({ params }: Pick<PageProps<"/members/[id]/edit">, "params">) {
  const { id } = await params;
  const [member, provinces] = await Promise.all([loadMemberOrNotFound(id), getProvinces()]);
  return (
    <div className="space-y-6">
      <Link
        href={ROUTES.members.detail(member.id)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> {member.fullName}
      </Link>
      <PageHeader
        title="Editar ficha"
        description={`Associado nº ${formatMemberNumber(member.memberNumber)} — as alterações ficam no histórico (antes/depois).`}
      />
      <MemberForm provinces={provinces} nationalities={nationalityOptions()} member={member} />
    </div>
  );
}
