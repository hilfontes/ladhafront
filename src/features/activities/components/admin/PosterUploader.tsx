"use client";

import { ImageIcon, Trash2Icon, UploadIcon } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { changeActivityPoster } from "../../actions/activity-actions";

const MAX_BYTES = 5 * 1024 * 1024;

/** UC-13 — Cartaz da actividade (JPG/PNG até 5 MB). */
export function PosterUploader({
  activityId,
  posterUrl,
  disabled,
}: {
  activityId: string;
  posterUrl: string | null;
  disabled: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const send = (file: File | null) => {
    if (file && file.size > MAX_BYTES) {
      setError("O cartaz não pode ter mais de 5 MB.");
      return;
    }
    if (file && !["image/jpeg", "image/png"].includes(file.type)) {
      setError("O cartaz tem de ser uma imagem JPG ou PNG.");
      return;
    }
    setError(null);
    const form = new FormData();
    if (file) form.set("poster", file);
    startTransition(async () => {
      const result = await changeActivityPoster(activityId, form);
      if (result.error) {
        setError(result.error.fieldErrors.poster?.[0] ?? result.error.message);
        return;
      }
      toast.success(file ? "Cartaz actualizado." : "Cartaz removido.");
      router.refresh();
    });
  };

  return (
    <section className="space-y-3 rounded-2xl border bg-card p-5 shadow-xs">
      <h2 className="font-semibold">Cartaz</h2>
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex h-40 w-28 items-center justify-center overflow-hidden rounded-xl border bg-muted">
          {posterUrl ? (
            <Image src={posterUrl} alt="Cartaz actual" fill sizes="112px" className="object-cover" />
          ) : (
            <ImageIcon className="size-8 text-muted-foreground" aria-hidden />
          )}
        </div>
        <div className="space-y-2">
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png"
            className="sr-only"
            aria-label="Escolher cartaz"
            onChange={(e) => {
              send(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-full px-4"
              disabled={disabled || isPending}
              onClick={() => input.current?.click()}
            >
              <UploadIcon /> {posterUrl ? "Trocar cartaz" : "Carregar cartaz"}
            </Button>
            {posterUrl && (
              <Button
                type="button"
                variant="ghost"
                className="h-9 rounded-full px-4"
                disabled={disabled || isPending}
                onClick={() => send(null)}
              >
                <Trash2Icon /> Remover
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">JPG ou PNG até 5 MB. Os cartazes verticais ficam melhor.</p>
          {error && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
