import { UserXIcon } from "lucide-react";
import Link from "next/link";

import { ROUTES } from "@/constants/routes";

export default function MemberNotFound() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
      <UserXIcon className="size-8 text-muted-foreground" />
      <p className="font-medium">Associado não encontrado</p>
      <p className="max-w-sm text-sm text-muted-foreground">
        A ficha pode ter sido eliminada (criada por erro) ou o endereço está incorrecto.
      </p>
      <Link href={ROUTES.members.list} className="text-sm font-semibold text-primary hover:underline">
        Voltar à lista de associados
      </Link>
    </div>
  );
}
