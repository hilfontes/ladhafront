"use client";

import { CameraIcon, FileCheck2Icon, FileUpIcon, Trash2Icon, XIcon } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useRef } from "react";

import { ROUTES } from "@/constants/routes";
import { MAX_PHOTO_BYTES, MAX_SIGNED_FORM_BYTES } from "../constants";

interface PhotoPickerProps {
  memberId?: string;
  hasCurrentPhoto: boolean;
  file: File | null;
  removeCurrent: boolean;
  onChange: (change: { file: File | null; removeCurrent: boolean }) => void;
  onError: (message: string) => void;
}

/** Moldura "FOTOGRAFIA" da ficha: escolher (ou tirar no telemóvel), pré-visualizar, remover. */
export function PhotoPicker({ memberId, hasCurrentPhoto, file, removeCurrent, onChange, onError }: PhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  // Liberta o URL temporário quando a pré-visualização muda ou desaparece.
  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const handleSelect = (selected: File | undefined) => {
    if (!selected) return;
    if (!["image/jpeg", "image/png"].includes(selected.type)) {
      onError("A fotografia tem de ser JPG ou PNG.");
      return;
    }
    if (selected.size > MAX_PHOTO_BYTES) {
      onError("A fotografia não pode ter mais de 2 MB.");
      return;
    }
    onChange({ file: selected, removeCurrent: false });
  };

  const showCurrent = !file && hasCurrentPhoto && !removeCurrent && memberId;
  const src = previewUrl ?? (showCurrent ? ROUTES.members.photo(memberId) : null);

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="group relative flex h-40 w-32 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed bg-muted text-xs font-semibold tracking-wide text-muted-foreground uppercase transition-colors hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        aria-label={src ? "Substituir fotografia" : "Escolher fotografia"}
      >
        {src ? (
          <Image src={src} alt="Fotografia do associado" fill unoptimized className="object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-2">
            <CameraIcon className="size-6" />
            Fotografia
          </span>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png"
        capture="user"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          handleSelect(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <p className="text-center text-xs text-muted-foreground">JPG ou PNG, até 2 MB</p>
      {(file || showCurrent) && (
        <button
          type="button"
          onClick={() => onChange({ file: null, removeCurrent: Boolean(hasCurrentPhoto) })}
          className="inline-flex items-center gap-1 text-xs font-semibold text-destructive hover:underline"
        >
          <Trash2Icon className="size-3.5" /> Remover
        </button>
      )}
      {removeCurrent && !file && (
        <button
          type="button"
          onClick={() => onChange({ file: null, removeCurrent: false })}
          className="text-xs font-semibold text-primary hover:underline"
        >
          Manter fotografia actual
        </button>
      )}
    </div>
  );
}

interface SignedFormPickerProps {
  memberId?: string;
  hasCurrent: boolean;
  file: File | null;
  onChange: (file: File | null) => void;
  onError: (message: string) => void;
}

/** Ficha assinada digitalizada (PDF/JPG/PNG até 5 MB). */
export function SignedFormPicker({ memberId, hasCurrent, file, onChange, onError }: SignedFormPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed p-3">
      <FileCheck2Icon className="size-5 text-muted-foreground" />
      <div className="min-w-0 flex-1 text-sm">
        {file ? (
          <span className="font-medium">{file.name}</span>
        ) : hasCurrent && memberId ? (
          <a
            href={ROUTES.members.signedForm(memberId)}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-primary hover:underline"
          >
            Ver ficha assinada actual
          </a>
        ) : (
          <span className="text-muted-foreground">Nenhum ficheiro (PDF, JPG ou PNG, até 5 MB)</span>
        )}
      </div>
      {file && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="rounded-full p-1 text-muted-foreground hover:bg-muted"
          aria-label="Remover ficheiro escolhido"
        >
          <XIcon className="size-4" />
        </button>
      )}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
      >
        <FileUpIcon className="size-3.5" />
        {hasCurrent || file ? "Substituir" : "Carregar"}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/jpeg,image/png"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const selected = event.target.files?.[0];
          event.target.value = "";
          if (!selected) return;
          if (selected.size > MAX_SIGNED_FORM_BYTES) {
            onError("A ficha assinada não pode ter mais de 5 MB.");
            return;
          }
          onChange(selected);
        }}
      />
    </div>
  );
}
