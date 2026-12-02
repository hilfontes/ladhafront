import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { SectionError } from "@/components/feedback/SectionError";
import { AdminUsersTable } from "@/features/settings/components/AdminUsersTable";
import { Notice, SectionSkeleton } from "@/features/settings/components/settings-ui";
import { getAdminUsers } from "@/features/settings/queries/settings.queries";
import type { AdminUsers } from "@/features/settings/schemas/settings.schema";
import { logger } from "@/lib/logger";

export const metadata: Metadata = { title: "Utilizadores — Configurações" };

/** Instante actual (para "convite expirado"); fora do componente por causa da pureza do render. */
function nowIso(): string {
  return new Date().toISOString();
}

/** UC-19 — ECR-32 Configurações → Utilizadores. */
export default function AdminUsersPage() {
  return (
    <div className="space-y-4">
      <Notice tone="warning">
        O login, o 2FA e as sessões chegam com o UC-A01: por agora as contas ficam registadas e o convite de activação
        só é registado (os emails chegam com o UC-18). Tem de existir sempre pelo menos um Super Admin activo.
      </Notice>
      <Suspense fallback={<SectionSkeleton />}>
        <UsersContent />
      </Suspense>
    </div>
  );
}

async function UsersContent() {
  await connection();
  let data: AdminUsers;
  try {
    data = await getAdminUsers();
  } catch (err) {
    logger.error({ err: String(err) }, "Failed to load admin users");
    return <SectionError title="Não foi possível carregar as contas da administração." />;
  }
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        {data.users.length} conta{data.users.length === 1 ? "" : "s"} · {data.activeSuperAdmins} Super Admin
        {data.activeSuperAdmins === 1 ? "" : "s"} activo{data.activeSuperAdmins === 1 ? "" : "s"}
      </p>
      <AdminUsersTable users={data.users} now={nowIso()} />
    </div>
  );
}
