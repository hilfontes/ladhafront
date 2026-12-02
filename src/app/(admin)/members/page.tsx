import { UserPlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { PageHeader } from "@/components/layout/PageHeader";
import { Pagination } from "@/components/layout/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/constants/routes";
import { ExportMembersDialog } from "@/features/members/components/ExportMembersDialog";
import { MembersFilters } from "@/features/members/components/MembersFilters";
import { MembersTable } from "@/features/members/components/MembersTable";
import { getMembers, getProvinces } from "@/features/members/queries/members.queries";
import { parseMemberFilters, type MemberFilters } from "@/features/members/schemas/member-filters.schema";
import type { PaginatedMembers, Province } from "@/features/members/schemas/member.schema";
import { logger } from "@/lib/logger";

export const metadata: Metadata = {
  title: "Associados",
  description: "Pesquisa, filtros e exportação da lista de associados da LADHA.",
};

/** UC-02 — Consultar e Pesquisar Associados (ECR-02). */
export default function MembersPage({ searchParams }: PageProps<"/members">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Associados"
        description="Pesquise por nº, nome, email, telefone ou BI; os filtros ficam no endereço da página."
        actions={
          <>
            <Suspense fallback={<Skeleton className="h-10 w-28 rounded-full" />}>
              <ExportMembersDialog />
            </Suspense>
            <Link
              href={ROUTES.members.new}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/85"
            >
              <UserPlusIcon className="size-4" /> Novo associado
            </Link>
          </>
        }
      />
      <Suspense fallback={<Skeleton className="h-[74px] rounded-2xl" />}>
        <FiltersLoader />
      </Suspense>
      <Suspense fallback={<ListSkeleton />}>
        <MembersList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function FiltersLoader() {
  await connection();
  let provinces: Province[] = [];
  try {
    provinces = await getProvinces();
  } catch (err) {
    // Os filtros continuam utilizáveis sem a lista de províncias.
    logger.error({ err: String(err) }, "Failed to load provinces");
  }
  return <MembersFilters provinces={provinces} />;
}

async function MembersList({ searchParams }: { searchParams: PageProps<"/members">["searchParams"] }) {
  const filters = parseMemberFilters(await searchParams);
  let result: PaginatedMembers;
  try {
    result = await getMembers(filters);
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load members");
    return <SectionError title="Não foi possível carregar os associados." />;
  }

  if (result.items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
        <p className="font-medium">Nenhum associado encontrado com estes critérios</p>
        <Link href={ROUTES.members.list} className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">
          Limpar filtros
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        <span className="font-semibold text-foreground">{result.total}</span> associado{result.total === 1 ? "" : "s"}
      </p>
      <MembersTable members={result.items} />
      <Pagination page={result.page} totalPages={result.totalPages} hrefFor={(page) => pageHref(filters, page)} />
    </div>
  );
}

function pageHref(filters: MemberFilters, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, page })) {
    if (value !== undefined && !(key === "page" && value === 1)) params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `${ROUTES.members.list}?${query}` : ROUTES.members.list;
}

function ListSkeleton() {
  return (
    <div className="space-y-2 rounded-2xl border bg-card p-4" aria-busy aria-label="A carregar associados">
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}
