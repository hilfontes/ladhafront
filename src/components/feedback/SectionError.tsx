import { CircleAlertIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface SectionErrorProps {
  title: string;
  description?: string;
  className?: string;
}

/** Erro de uma secção, sem derrubar o resto da página. */
export function SectionError({
  title,
  description = "Verifique se a API da LADHA está a correr e tente recarregar a página.",
  className,
}: SectionErrorProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm",
        className,
      )}
    >
      <CircleAlertIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div>
        <p className="font-medium text-destructive">{title}</p>
        <p className="mt-0.5 text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
