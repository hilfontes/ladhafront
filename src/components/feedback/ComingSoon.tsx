import { ConstructionIcon } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { ROUTES } from "@/constants/routes";

interface ComingSoonProps {
  title: string;
  /** Casos de uso da spec que esta página vai implementar. */
  useCases: string;
}

/** Página provisória para secções ainda não implementadas. */
export function ComingSoon({ title, useCases }: ComingSoonProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} />
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
        <ConstructionIcon className="size-8 text-brand-wine" />
        <p className="font-medium">Em desenvolvimento</p>
        <p className="max-w-md text-sm text-muted-foreground">
          Esta página vai implementar {useCases} da especificação funcional.
        </p>
        <Link href={ROUTES.dashboard} className="text-sm font-medium text-primary hover:underline">
          Voltar ao dashboard
        </Link>
      </div>
    </div>
  );
}
