"use client";

import { ArrowDownIcon, ArrowUpIcon, ExternalLinkIcon, PlusIcon, RotateCcwIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { CONTROL_CLASS, FormField } from "@/components/forms/FormField";
import { Button, buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import {
  DEFAULT_SITE_CONTENT,
  SITE_MAX_CARDS,
  SITE_MAX_VOLUNTEER_CARDS,
  SITE_SECTIONS,
  type SiteCard,
  type SiteContent,
  type SiteSectionKey,
} from "@/features/site/content";
import { cn } from "@/lib/utils";
import { updateSiteContent } from "../actions/settings-actions";
import { useSettingsAction } from "./BillingSettingsForms";
import { Toggle } from "./settings-ui";

// ─── Campos de cada secção (além dos comuns: menu, etiqueta, título, introdução) ──

interface TextField {
  kind: "text";
  field: string;
  label: string;
  max: number;
  rows?: number;
  required?: boolean;
  hint?: string;
  wide?: boolean;
}
interface ListField {
  kind: "list";
  field: string;
  label: string;
  itemLabel: string;
  min: number;
  /** Máximo de blocos (por omissão, SITE_MAX_CARDS). */
  max?: number;
  titleLabel: string;
  titleMax: number;
  textMax: number;
  hint?: string;
}
type Field = TextField | ListField;

const text = (field: string, label: string, max: number, opts: Partial<TextField> = {}): TextField => ({
  kind: "text",
  field,
  label,
  max,
  ...opts,
});
const list = (field: string, label: string, opts: Omit<ListField, "kind" | "field" | "label">): ListField => ({
  kind: "list",
  field,
  label,
  ...opts,
});
const blocks = (min: number, titleMax = 60, textMax = 600) =>
  ({ itemLabel: "Bloco", min, titleLabel: "Título", titleMax, textMax }) as const;
const figures = (min: number) =>
  ({
    itemLabel: "Número",
    min,
    titleLabel: "Valor em destaque",
    titleMax: 20,
    textMax: 250,
    hint: "O valor aparece em grande (ex.: 18–20%, 5.000, 3+) e o texto por baixo.",
  }) as const;

const SECTION_FIELDS: Record<SiteSectionKey, Field[]> = {
  about: [
    text("lead", "Texto de abertura", 600, { required: true, rows: 3, wide: true, hint: "Aparece em destaque, logo a seguir ao título." }),
    text("body", "Texto", 3000, { rows: 7, wide: true, hint: "Separe os parágrafos com uma linha em branco." }),
    text("quote", "Citação", 300, { rows: 2, wide: true, hint: "Caixa em destaque ao lado do texto. Deixe vazio para não mostrar." }),
    text("quoteCaption", "Legenda da citação", 150, { wide: true }),
  ],
  pillars: [
    list("items", "Blocos principais (missão, visão…)", blocks(1)),
    text("valuesTitle", "Título dos valores", 80, { wide: true }),
    list("values", "Valores", { ...blocks(0, 60, 300), itemLabel: "Valor" }),
  ],
  actions: [
    list("items", "Actividades", { ...blocks(1), itemLabel: "Actividade" }),
    text("ctaTitle", "Título do convite", 80, { hint: "Caixa azul no fim da secção. Vazio: não aparece." }),
    text("ctaButton", "Texto do botão do convite", 40, { hint: "O botão leva aos Contactos." }),
    text("ctaText", "Texto do convite", 300, { rows: 2, wide: true }),
  ],
  figures: [list("items", "Números", figures(1)), text("note", "Nota (fontes)", 400, { rows: 2, wide: true })],
  results: [list("items", "Números", figures(1)), text("note", "Nota", 800, { rows: 3, wide: true })],
  focus: [list("items", "Razões", { ...blocks(1, 60, 400), itemLabel: "Razão" })],
  programme: [
    list("items", "Eixos", { ...blocks(1, 60, 400), itemLabel: "Eixo" }),
    text("goalsTitle", "Título das metas", 80, { wide: true }),
    list("goals", "Metas", { ...figures(0), itemLabel: "Meta", textMax: 200 }),
    text("note", "Nota (monitorização)", 400, { rows: 2, wide: true }),
  ],
  partners: [list("items", "Parceiros", { ...blocks(1, 80, 300), itemLabel: "Parceiro", titleLabel: "Nome" })],
  volunteer: [
    text("itemsTitle", "Título das qualidades", 80, { wide: true }),
    list("items", "Qualidades do voluntário", {
      ...blocks(0, 60, 300),
      itemLabel: "Qualidade",
      max: SITE_MAX_VOLUNTEER_CARDS,
    }),
    text("ctaButton", "Texto do botão", 40, { hint: "O botão leva aos Contactos. Vazio: não aparece." }),
  ],
  support: [
    text("account", "Número da conta", 40, { hint: "Vazio: não aparece." }),
    text("iban", "IBAN", 40, { hint: "Vazio: não aparece." }),
    text("note", "Nota", 300, { rows: 2, wide: true, hint: "Ex.: valor mínimo da quota." }),
  ],
  statutes: [
    list("items", "Pontos principais", { ...blocks(0, 60, 400), itemLabel: "Ponto" }),
    text("documentLabel", "Texto da ligação para o documento", 60),
    text("documentUrl", "Endereço do documento (PDF)", 500, {
      hint: "Caminho no site (ex.: /docs/estatutos-ladha.pdf) ou um endereço https://. Vazio: sem ligação.",
    }),
  ],
  contacts: [],
};

type Section = SiteContent[SiteSectionKey];
type Fields = Record<string, unknown>;

/** UC-19 — textos e nomes do menu do site público (página inicial). */
export function SiteContentForm({ initial }: { initial: SiteContent }) {
  const [site, setSite] = useState<SiteContent>(initial);
  const { errors, setErrors, isPending, run } = useSettingsAction();

  const setHero = (patch: Partial<SiteContent["hero"]>) => setSite((s) => ({ ...s, hero: { ...s.hero, ...patch } }));
  const setSection = (key: SiteSectionKey, patch: Fields) =>
    setSite((s) => ({ ...s, [key]: { ...s[key], ...patch } }));

  /** Campo de texto ligado ao erro da API pelo caminho (ex.: `pillars.items.0.title`). */
  const input = (
    path: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
    opts: { required?: boolean; hint?: ReactNode; rows?: number; wide?: boolean; max?: number } = {},
  ) => {
    const id = `site-${path.replaceAll(".", "-")}`;
    return (
      <FormField
        key={path}
        id={id}
        label={label}
        required={opts.required}
        hint={opts.hint}
        error={errors[path]}
        className={opts.wide ? "sm:col-span-2" : undefined}
      >
        {opts.rows ? (
          <textarea
            id={id}
            rows={opts.rows}
            value={value}
            maxLength={opts.max}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={errors[path] ? true : undefined}
            className={cn(CONTROL_CLASS, "h-auto py-2 leading-relaxed")}
          />
        ) : (
          <input
            id={id}
            value={value}
            maxLength={opts.max}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={errors[path] ? true : undefined}
            className={CONTROL_CLASS}
          />
        )}
      </FormField>
    );
  };

  const commonFields = (key: SiteSectionKey) => {
    const section = site[key] as Section;
    return (
      <>
        <div className="flex flex-wrap gap-x-6 sm:col-span-2">
          <Toggle
            id={`site-${key}-visible`}
            label="Mostrar no site"
            hint="Desligado: a secção deixa de aparecer na página."
            checked={section.visible}
            onChange={(visible) => setSection(key, { visible })}
          />
          <Toggle
            id={`site-${key}-inMenu`}
            label="Mostrar no menu do topo"
            hint="Acrescenta um item no menu que leva a esta secção."
            checked={section.inMenu}
            disabled={!section.visible}
            onChange={(inMenu) => setSection(key, { inMenu })}
          />
        </div>
        {input(`${key}.menuLabel`, "Nome no menu", section.menuLabel, (menuLabel) => setSection(key, { menuLabel }), {
          required: true,
          max: 30,
        })}
        {input(`${key}.eyebrow`, "Etiqueta", section.eyebrow, (eyebrow) => setSection(key, { eyebrow }), {
          max: 60,
          hint: "Texto pequeno por cima do título (opcional).",
        })}
        {input(`${key}.title`, "Título da secção", section.title, (title) => setSection(key, { title }), {
          required: true,
          wide: true,
          max: 120,
        })}
        {input(`${key}.intro`, "Introdução", section.intro, (intro) => setSection(key, { intro }), {
          wide: true,
          rows: 2,
          max: 600,
          hint: "Texto debaixo do título (opcional).",
        })}
      </>
    );
  };

  const listEditor = (key: SiteSectionKey, spec: ListField) => {
    const path = `${key}.${spec.field}`;
    const items = (site[key] as unknown as Fields)[spec.field] as SiteCard[];
    const max = spec.max ?? SITE_MAX_CARDS;
    const update = (next: SiteCard[]) => setSection(key, { [spec.field]: next });
    const move = (from: number, to: number) => {
      const next = [...items];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      update(next);
    };
    return (
      <div key={path} className="space-y-3 sm:col-span-2">
        <div>
          <p className="text-sm font-medium">
            {spec.label}{" "}
            <span className="font-normal text-muted-foreground">
              ({items.length} de {max})
            </span>
          </p>
          {spec.hint && <p className="text-xs text-muted-foreground">{spec.hint}</p>}
        </div>
        {errors[path] && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {errors[path]}
          </p>
        )}
        <ol className="space-y-3">
          {items.map((item, index) => (
            <li key={index} className="space-y-3 rounded-xl border bg-muted/30 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {spec.itemLabel} {index + 1}
                </span>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Subir: ${spec.itemLabel} ${index + 1}`}
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                  >
                    <ArrowUpIcon />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Descer: ${spec.itemLabel} ${index + 1}`}
                    disabled={index === items.length - 1}
                    onClick={() => move(index, index + 1)}
                  >
                    <ArrowDownIcon />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive"
                    aria-label={`Remover: ${spec.itemLabel} ${index + 1}`}
                    disabled={items.length <= spec.min}
                    onClick={() => update(items.filter((_, i) => i !== index))}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </div>
              <div className="grid gap-3">
                {input(
                  `${path}.${index}.title`,
                  spec.titleLabel,
                  item.title,
                  (title) => update(items.map((c, i) => (i === index ? { ...c, title } : c))),
                  { required: true, max: spec.titleMax },
                )}
                {input(
                  `${path}.${index}.text`,
                  "Texto",
                  item.text,
                  (value) => update(items.map((c, i) => (i === index ? { ...c, text: value } : c))),
                  { required: true, rows: 3, max: spec.textMax },
                )}
              </div>
            </li>
          ))}
        </ol>
        <Button
          type="button"
          variant="outline"
          className="rounded-full"
          disabled={items.length >= max}
          onClick={() => update([...items, { title: "", text: "" }])}
        >
          <PlusIcon /> Acrescentar
        </Button>
      </div>
    );
  };

  const sectionFields = (key: SiteSectionKey) =>
    SECTION_FIELDS[key].map((spec) =>
      spec.kind === "list"
        ? listEditor(key, spec)
        : input(
            `${key}.${spec.field}`,
            spec.label,
            String((site[key] as unknown as Fields)[spec.field] ?? ""),
            (value) => setSection(key, { [spec.field]: value }),
            spec,
          ),
    );

  const hasErrorIn = (prefix: string) => Object.keys(errors).some((path) => path === prefix || path.startsWith(`${prefix}.`));

  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => updateSiteContent(site),
          () => toast.success("Textos do site gravados. Já estão visíveis na página inicial."),
        );
      }}
    >
      <Group title="Destaque (primeiro slide do carrossel)" open={hasErrorIn("hero") || hasErrorIn("tagline")}>
        {input("tagline", "Frase de destaque", site.tagline, (tagline) => setSite((s) => ({ ...s, tagline })), {
          required: true,
          max: 80,
          hint: "Também aparece na página de entrada.",
        })}
        {input("hero.title", "Título principal", site.hero.title, (title) => setHero({ title }), {
          required: true,
          wide: true,
          max: 150,
          hint: "As palavras entre *asteriscos* ficam realçadas.",
        })}
        {input("hero.text", "Texto de apresentação", site.hero.text, (value) => setHero({ text: value }), {
          required: true,
          wide: true,
          rows: 3,
          max: 400,
        })}
        {input("hero.primaryButton", "Botão principal", site.hero.primaryButton, (primaryButton) => setHero({ primaryButton }), {
          required: true,
          max: 40,
          hint: "Leva à primeira secção visível.",
        })}
        {input(
          "hero.secondaryButton",
          "Botão de acesso",
          site.hero.secondaryButton,
          (secondaryButton) => setHero({ secondaryButton }),
          { required: true, max: 40, hint: "Leva à página de entrada." },
        )}
      </Group>

      {SITE_SECTIONS.map(({ key, name }) => {
        const section = site[key] as Section;
        return (
          <Group
            key={key}
            title={name}
            badge={!section.visible ? "Escondida" : section.inMenu ? `Menu: ${section.menuLabel || "—"}` : "Na página"}
            tone={!section.visible ? "muted" : section.inMenu ? "menu" : "page"}
            open={hasErrorIn(key)}
          >
            {commonFields(key)}
            {sectionFields(key)}
            {key === "contacts" && (
              <p className="text-xs text-muted-foreground sm:col-span-2">
                A morada, os telefones, o fax e o email vêm dos dados da organização (acima).
              </p>
            )}
          </Group>
        );
      })}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
        <div className="flex flex-wrap gap-2">
          <Link
            href={ROUTES.home}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "ghost", className: "rounded-full" })}
          >
            <ExternalLinkIcon /> Ver o site
          </Link>
          <Button
            type="button"
            variant="ghost"
            className="rounded-full"
            disabled={isPending}
            onClick={() => {
              setSite(structuredClone(DEFAULT_SITE_CONTENT));
              setErrors({});
              toast.info("Textos de origem repostos no formulário. Grave para os publicar.");
            }}
          >
            <RotateCcwIcon /> Repor textos de origem
          </Button>
        </div>
        <Button type="submit" className="h-10 rounded-full px-5" disabled={isPending}>
          {isPending ? "A gravar…" : "Gravar e publicar"}
        </Button>
      </div>
    </form>
  );
}

/** Secção do formulário que abre e fecha (abre sozinha quando a API devolve erros nela). */
function Group({
  title,
  badge,
  tone = "menu",
  open,
  children,
}: {
  title: string;
  badge?: string;
  tone?: "menu" | "page" | "muted";
  open?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (open && ref.current) ref.current.open = true;
  }, [open]);
  return (
    <details ref={ref} className="group rounded-xl border bg-background/50 open:bg-background">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
        <span className="font-medium">{title}</span>
        <span className="flex items-center gap-2">
          {badge && (
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
                tone === "menu" && "bg-primary/10 text-primary",
                tone === "page" && "bg-brand-blue/10 text-brand-blue",
                tone === "muted" && "bg-muted text-muted-foreground",
              )}
            >
              {badge}
            </span>
          )}
          <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-180">
            ▾
          </span>
        </span>
      </summary>
      <div className="grid gap-4 border-t px-4 py-4 sm:grid-cols-2">{children}</div>
    </details>
  );
}
