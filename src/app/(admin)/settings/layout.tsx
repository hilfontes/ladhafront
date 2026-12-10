import { PageHeader } from "@/components/layout/PageHeader";
import { Suspense } from "react";

import { SettingsNav } from "@/features/settings/components/SettingsNav";
import { getAdminSession } from "@/lib/admin-session";

/**
 * Configurações (UC-06, UC-19).
 * Só o Super Admin altera (a API recusa com 403); o Administrador consulta.
 */
export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Configurações"
        description="Jóia e quotas, contas da administração, dados da organização e parâmetros do sistema. Todas as alterações ficam na auditoria."
      />
      <Suspense fallback={<SettingsNav />}>
        <RoleAwareSettingsNav />
      </Suspense>
      {children}
    </div>
  );
}

async function RoleAwareSettingsNav() {
  const session = await getAdminSession();
  return <SettingsNav superAdmin={!session || session.adminRole === "SUPER_ADMIN"} />;
}
