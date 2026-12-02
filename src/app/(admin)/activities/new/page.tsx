import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { ROUTES } from "@/constants/routes";
import { ActivityForm } from "@/features/activities/components/admin/ActivityForm";

export const metadata: Metadata = {
  title: "Nova actividade",
  description: "Criar uma actividade e os tipos de ingresso (UC-13).",
};

/** UC-13 — Nova actividade (ECR-18). */
export default function NewActivityPage() {
  return (
    <div className="space-y-6">
      <Link
        href={ROUTES.activities.list}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> Actividades
      </Link>
      <PageHeader
        title="Nova actividade"
        description="Guarde como rascunho (invisível no portal) ou publique já. O cartaz carrega-se depois de criar."
      />
      <ActivityForm />
    </div>
  );
}
