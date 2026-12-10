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
  SITE_SECTIONS,
  type SiteCard,
  type SiteContent,
  type SiteSectionKey,
} from "@/features/site/content";
import { cn } from "@/lib/utils";
import { updateSiteContent } from "../actions/settings-actions";
import { useSettingsAction } from "./BillingSettingsForms";
import { Toggle } from "./settings-ui";

const SECTION_NAMES: Record<SiteSectionKey, string> = {
  about: "Quem somos",
  pillars: "Missão, visão e valores",
  actions: "O que fazemos",
  contacts: "Contactos",
};

type CardsKey = "pillars" | "actions";

/** UC-19 — textos e nomes do menu do site público (página inicial). */
export function SiteContentForm({ initial }: { initial: SiteContent }) {
  const [site, setSite] = useState<SiteContent>(initial);
  const { errors, setErrors, isPending, run } = useSettingsAction();

  const setHero = (patch: Partial<SiteContent["hero"]>) => setSite((s) => ({ ...s, hero: { ...s.hero, ...patch } }));
  const setSection = <K extends SiteSectionKey>(key: K, patch: Partial<SiteContent[K]>) =>
    setSite((s) => ({ ...s, [key]: { ...s[key], ...patch } }));
  const setCards = (key: CardsKey, items: SiteCard[]) => setSection(key, { items });

  /** Campo de texto ligado ao erro da API pelo caminho (ex.: `pillars.items.0.title`). */
  const text = (
    path: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
    opts: { required?: boolean; hint?: ReactNode; rows?: number; wide?: boolean; max?: number } = {},
  ) => {
    const id = `site-${path.replaceAll(".", "-")}`;
    return (
      <FormField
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

  /** Campos comuns a todas as secções: mostrar, nome no menu, etiqueta e título. */
  const sectionHeader = (key: SiteSectionKey) => (
    <>
      <div className="sm:col-span-2">
        <Toggle
          id={`site-${key}-visible`}
          label="Mostrar no site"
          hint="Desligado: a secção e o item do menu deixam de aparecer."
          checked={site[key].visible}
          onChange={(visible) => setSection(key, { visible })}
        />
      </div>
      {text(`${key}.menuLabel`, "Nome no menu", site[key].menuLabel, (menuLabel) => setSection(key, { menuLabel }), {
        required: true,
        max: 30,
        hint: "Aparece no menu do topo da página.",
      })}
      {text(`${key}.eyebrow`, "Etiqueta", site[key].eyebrow, (eyebrow) => setSection(key, { eyebrow }), {
        max: 60,
        hint: "Texto pequeno por cima do título (opcional).",
      })}
      {text(`${key}.title`, "Título da secção", site[key].title, (title) => setSection(key, { title }), {
        required: true,
        wide: true,
        max: 120,
      })}
    </>
  );

  const cardsEditor = (key: CardsKey, itemLabel: string) => {
    const items = site[key].items;
    const move = (from: number, to: number) => {
      const next = [...items];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      setCards(key, next);
    };
    return (
      <div className="space-y-3 sm:col-span-2">
        <p className="text-sm font-medium">
          Blocos <span className="font-normal text-muted-foreground">({items.length} de {SITE_MAX_CARDS})</span>
        </p>
        {errors[`${key}.items`] && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {errors[`${key}.items`]}
          </p>
        )}
        <ol className="space-y-3">
          {items.map((item, index) => (
            <li key={index} className="space-y-3 rounded-xl border bg-muted/30 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {itemLabel} {index + 1}
                </span>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Subir o bloco ${index + 1}`}
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                  >
                    <ArrowUpIcon />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Descer o bloco ${index + 1}`}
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
                    aria-label={`Remover o bloco ${index + 1}`}
                    disabled={items.length === 1}
                    onClick={() => setCards(key, items.filter((_, i) => i !== index))}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </div>
              <div className="grid gap-3">
                {text(
                  `${key}.items.${index}.title`,
                  "Título",
                  item.title,
                  (title) => setCards(key, items.map((c, i) => (i === index ? { ...c, title } : c))),
                  { required: true, max: 60 },
                )}
                {text(
                  `${key}.items.${index}.text`,
                  "Texto",
                  item.text,
                  (value) => setCards(key, items.map((c, i) => (i === index ? { ...c, text: value } : c))),
                  { required: true, rows: 3, max: 600 },
                )}
              </div>
            </li>
          ))}
        </ol>
        <Button
          type="button"
          variant="outline"
          className="rounded-full"
          disabled={items.length >= SITE_MAX_CARDS}
          onClick={() => setCards(key, [...items, { title: "", text: "" }])}
        >
          <PlusIcon /> Acrescentar bloco
        </Button>
      </div>
    );
  };

  const sectionBody: Record<SiteSectionKey, ReactNode> = {
    about: (
      <>
        {text("about.lead", "Texto de abertura", site.about.lead, (lead) => setSection("about", { lead }), {
          required: true,
          wide: true,
          rows: 3,
          max: 600,
          hint: "Aparece em destaque, logo a seguir ao título.",
        })}
        {text("about.body", "Texto", site.about.body, (body) => setSection("about", { body }), {
          wide: true,
          rows: 6,
          max: 3000,
          hint: "Separe os parágrafos com uma linha em branco.",
        })}
        {text("about.quote", "Citação", site.about.quote, (quote) => setSection("about", { quote }), {
          wide: true,
          rows: 2,
          max: 300,
          hint: "Caixa em destaque ao lado do texto. Deixe vazio para não mostrar.",
        })}
        {text(
          "about.quoteCaption",
          "Legenda da citação",
          site.about.quoteCaption,
          (quoteCaption) => setSection("about", { quoteCaption }),
          { wide: true, max: 150 },
        )}
      </>
    ),
    pillars: cardsEditor("pillars", "Bloco"),
    actions: (
      <>
        {cardsEditor("actions", "Actividade")}
        <p className="pt-2 text-sm font-medium sm:col-span-2">Convite no fim da secção</p>
        {text("actions.ctaTitle", "Título do convite", site.actions.ctaTitle, (ctaTitle) => setSection("actions", { ctaTitle }), {
          max: 80,
          hint: "Deixe vazio para não mostrar o convite.",
        })}
        {text("actions.ctaButton", "Texto do botão", site.actions.ctaButton, (ctaButton) => setSection("actions", { ctaButton }), {
          max: 40,
          hint: "O botão leva aos Contactos.",
        })}
        {text("actions.ctaText", "Texto do convite", site.actions.ctaText, (ctaText) => setSection("actions", { ctaText }), {
          wide: true,
          rows: 2,
          max: 300,
        })}
      </>
    ),
    contacts: (
      <>
        {text("contacts.text", "Texto", site.contacts.text, (value) => setSection("contacts", { text: value }), {
          wide: true,
          rows: 3,
          max: 400,
        })}
        <p className="text-xs text-muted-foreground sm:col-span-2">
          A morada, os telefones, o fax e o email vêm dos dados da organização (acima).
        </p>
      </>
    ),
  };

  const sectionHasError = (key: string) => Object.keys(errors).some((path) => path.startsWith(`${key}.`));

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => updateSiteContent(site),
          () => toast.success("Textos do site gravados. Já estão visíveis na página inicial."),
        );
      }}
    >
      <Group title="Destaque (topo da página)" open={sectionHasError("hero") || Boolean(errors.tagline)}>
        {text("tagline", "Frase de destaque", site.tagline, (tagline) => setSite((s) => ({ ...s, tagline })), {
          required: true,
          max: 80,
          hint: "Também aparece na página de entrada.",
        })}
        {text("hero.title", "Título principal", site.hero.title, (title) => setHero({ title }), {
          required: true,
          wide: true,
          max: 150,
          hint: "As palavras entre *asteriscos* ficam realçadas na cor da LADHA.",
        })}
        {text("hero.text", "Texto de apresentação", site.hero.text, (value) => setHero({ text: value }), {
          required: true,
          wide: true,
          rows: 3,
          max: 400,
        })}
        {text("hero.primaryButton", "Botão principal", site.hero.primaryButton, (primaryButton) => setHero({ primaryButton }), {
          required: true,
          max: 40,
          hint: "Leva à primeira secção visível.",
        })}
        {text(
          "hero.secondaryButton",
          "Botão de acesso",
          site.hero.secondaryButton,
          (secondaryButton) => setHero({ secondaryButton }),
          { required: true, max: 40, hint: "Leva à página de entrada." },
        )}
      </Group>

      {SITE_SECTIONS.map(({ key }) => (
        <Group
          key={key}
          title={SECTION_NAMES[key]}
          badge={site[key].visible ? `Menu: ${site[key].menuLabel || "—"}` : "Escondida"}
          muted={!site[key].visible}
          open={sectionHasError(key)}
        >
          {sectionHeader(key)}
          {sectionBody[key]}
        </Group>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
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

/** Secção do formulário que abre e fecha (abre sozinha quando tem erros). */
function Group({
  title,
  badge,
  muted,
  open,
  children,
}: {
  title: string;
  badge?: string;
  muted?: boolean;
  open?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  // Abre quando a API devolve erros nesta secção; fora disso, quem abre e fecha é o utilizador.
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
                "rounded-full px-2.5 py-0.5 text-xs font-medium",
                muted ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary",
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
