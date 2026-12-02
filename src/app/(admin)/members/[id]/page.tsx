import { ArrowLeftIcon, KeyRoundIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { MemberDetailHeader } from "@/features/members/components/MemberDetailHeader";
import { MemberDuesTab } from "@/features/members/components/MemberDuesTab";
import { MemberHistoryTab } from "@/features/members/components/MemberHistoryTab";
import { MemberPaymentsTab } from "@/features/members/components/MemberPaymentsTab";
import { MemberProfileTab } from "@/features/members/components/MemberProfileTab";
import { MemberTabsNav, parseMemberTab, type MemberTabId } from "@/features/members/components/MemberTabs";
import { loadMemberOrNotFound } from "@/features/members/queries/load-member";
import type { MemberDetail } from "@/features/members/schemas/member.schema";

export const metadata: Metadata = {
  title: "Associado",
  description: "Ficha, quotas, pagamentos e histórico do associado.",
};

/** UC-02 — Detalhe do Associado (ECR-03). */
export default function MemberDetailPage({ params, searchParams }: PageProps<"/members/[id]">) {
  return (
    <div className="space-y-6">
      <Link
        href={ROUTES.members.list}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> Associados
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <MemberDetailView params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MemberDetailView({ params, searchParams }: PageProps<"/members/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const tab = parseMemberTab(query.tab);
  const member = await loadMemberOrNotFound(id);

  return (
    <div className="space-y-5">
      <MemberDetailHeader member={member} />
      <MemberTabsNav memberId={member.id} active={tab} />
      <Suspense key={tab} fallback={<Skeleton className="h-64 rounded-2xl" />}>
        <TabContent tab={tab} member={member} />
      </Suspense>
    </div>
  );
}

function TabContent({ tab, member }: { tab: MemberTabId; member: MemberDetail }) {
  switch (tab) {
    case "ficha":
      return <MemberProfileTab member={member} />;
    case "quotas":
      return <MemberDuesTab member={member} />;
    case "pagamentos":
      return <MemberPaymentsTab memberId={member.id} />;
    case "ingressos":
      return <MemberPaymentsTab memberId={member.id} onlyTickets />;
    case "historico":
      return <MemberHistoryTab memberId={member.id} />;
    case "acesso":
      return (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
          <KeyRoundIcon className="size-7 text-brand-wine" />
          <p className="font-medium">Acesso ao portal do associado</p>
          <p className="max-w-md text-sm text-muted-foreground">
            {member.email
              ? "O convite, o reenvio e a revogação do acesso chegam com o UC-04."
              : "Adicione um email na ficha para criar acesso ao portal (UC-04)."}
          </p>
        </div>
      );
  }
}

function DetailSkeleton() {
  return (
    <div className="space-y-5" aria-busy aria-label="A carregar o associado">
      <Skeleton className="h-28 rounded-2xl" />
      <Skeleton className="h-10 w-96 max-w-full rounded-full" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}
