"use client";

import { RotateCcwIcon } from "lucide-react";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-lg space-y-3 rounded-2xl border bg-card p-8 text-center">
      <p className="text-lg font-semibold">Ocorreu um erro inesperado</p>
      <p className="text-sm text-muted-foreground">
        Tente novamente. Se o problema persistir, contacte o suporte
        {error.digest ? ` indicando o código ${error.digest}` : ""}.
      </p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/85"
      >
        <RotateCcwIcon className="size-4" />
        Tentar novamente
      </button>
    </div>
  );
}
