import { SearchXIcon } from "lucide-react";
import Link from "next/link";

import { ROUTES } from "@/constants/routes";

export default function PortalActivityNotFound() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
      <SearchXIcon className="size-8 text-muted-foreground" />
      <p className="font-medium">Actividade não encontrada</p>
      <Link href={ROUTES.portal.activities} className="text-sm font-semibold text-primary hover:underline">
        Ver as actividades
      </Link>
    </div>
  );
}
