import { PageHeader } from "@/components/layout/PageHeader";
import { SettingsNav } from "@/features/settings/components/SettingsNav";

/**
 * Configurações (UC-06, UC-19).
 * TODO(UC-A01): só o Super Admin altera; o Administrador só consulta a Jóia e Quotas.
 */
export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Configurações"
        description="Jóia e quotas, contas da administração, dados da organização e parâmetros do sistema. Todas as alterações ficam na auditoria."
      />
      <SettingsNav />
      {children}
    </div>
  );
}
