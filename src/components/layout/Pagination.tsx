import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  /** URL de uma página (mantém os filtros actuais). */
  hrefFor: (page: number) => string;
  className?: string;
}

export function Pagination({ page, totalPages, hrefFor, className }: PaginationProps) {
  if (totalPages <= 1) return null;
  const linkClass =
    "inline-flex h-9 items-center gap-1 rounded-full border px-3 text-sm font-medium transition-colors hover:bg-muted";
  return (
    <nav aria-label="Paginação" className={cn("flex items-center justify-between gap-3", className)}>
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={linkClass} scroll={false}>
          <ChevronLeftIcon className="size-4" /> Anterior
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted-foreground">
        Página <span className="font-semibold text-foreground">{page}</span> de {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} className={linkClass} scroll={false}>
          Seguinte <ChevronRightIcon className="size-4" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
