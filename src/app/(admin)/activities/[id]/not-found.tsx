import { SearchXIcon } from "lucide-react";
import Link from "next/link";

import { ROUTES } from "@/constants/routes";

export default function ActivityNotFound() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
      <SearchXIcon className="size-8 text-muted-foreground" />
      <p className="font-medium">Actividade não encontrada</p>
      <Link href={ROUTES.activities.list} className="text-sm font-semibold text-primary hover:underline">
        Voltar às actividades
      </Link>
    </div>
  );
}
