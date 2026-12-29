import {
  ArrowRightIcon,
  BabyIcon,
  BookOpenIcon,
  Building2Icon,
  CalendarCheckIcon,
  CoinsIcon,
  EyeIcon,
  FileTextIcon,
  FlagIcon,
  GlobeIcon,
  GraduationCapIcon,
  HandshakeIcon,
  HeartHandshakeIcon,
  HeartPulseIcon,
  HospitalIcon,
  LandmarkIcon,
  type LucideIcon,
  MegaphoneIcon,
  MicroscopeIcon,
  PillIcon,
  ScaleIcon,
  ShapesIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StarIcon,
  TargetIcon,
  UserCheckIcon,
  UsersRoundIcon,
} from "lucide-react";
import { Suspense, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import { SITE_SECTIONS, type SiteCard, type SiteContent, type SiteSectionKey, toParagraphs } from "../content";
import { SiteContacts, SiteContactsSkeleton } from "./SiteContacts";

/** Ícones dos blocos, pela posição (1.º bloco, 2.º bloco, …). */
const ICONS: Record<string, LucideIcon[]> = {
  pillars: [TargetIcon, EyeIcon, StarIcon, SparklesIcon, ShieldCheckIcon, HeartPulseIcon],
  values: [HeartPulseIcon, ShieldCheckIcon, HandshakeIcon, GlobeIcon, StarIcon, SparklesIcon],
  actions: [UsersRoundIcon, MegaphoneIcon, GraduationCapIcon, GlobeIcon, BookOpenIcon, MicroscopeIcon],
  focus: [BabyIcon, MicroscopeIcon, PillIcon, HandshakeIcon, HeartPulseIcon, MegaphoneIcon],
  programme: [MicroscopeIcon, PillIcon, BookOpenIcon, MegaphoneIcon, GraduationCapIcon, GlobeIcon],
  partners: [FlagIcon, HospitalIcon, GlobeIcon, HandshakeIcon, UsersRoundIcon, Building2Icon],
  volunteer: [
    UsersRoundIcon,
    HeartHandshakeIcon,
    GraduationCapIcon,
    SparklesIcon,
    CalendarCheckIcon,
    ShapesIcon,
    HandshakeIcon,
    StarIcon,
  ],
  statutes: [ScaleIcon, UserCheckIcon, UsersRoundIcon, LandmarkIcon, HeartPulseIcon, CoinsIcon],
};
const iconAt = (group: string, index: number) => ICONS[group][index % ICONS[group].length];

export const anchorOf = (key: SiteSectionKey) => SITE_SECTIONS.find((s) => s.key === key)!.anchor;

/** Secções visíveis da página inicial, pela ordem definida em SITE_SECTIONS. */
export function HomeSections({ site }: { site: SiteContent }) {
  const visible = SITE_SECTIONS.filter((s) => site[s.key].visible);
  let shade = 0;
  return visible.map(({ key }) => {
    // O bloco "anemia falciforme" tem fundo escuro próprio; os outros alternam.
    const shaded = key === "focus" ? false : shade++ % 2 === 1;
    const Component = RENDERERS[key];
    return <Component key={key} site={site} shaded={shaded} />;
  });
}

type SectionProps = { site: SiteContent; shaded: boolean };

const RENDERERS: Record<SiteSectionKey, (props: SectionProps) => ReactNode> = {
  about: AboutSection,
  pillars: PillarsSection,
  actions: ActionsSection,
  figures: ({ site, shaded }) => <FiguresSection sectionKey="figures" site={site} shaded={shaded} />,
  results: ({ site, shaded }) => <FiguresSection sectionKey="results" site={site} shaded={shaded} />,
  focus: FocusSection,
  programme: ProgrammeSection,
  partners: PartnersSection,
  volunteer: VolunteerSection,
  support: SupportSection,
  statutes: StatutesSection,
  contacts: ContactsSection,
};

// ─── Estrutura comum ────────────────────────────────────────────────────────

function Section({
  sectionKey,
  shaded,
  className,
  tone = "default",
  children,
}: {
  sectionKey: SiteSectionKey;
  shaded: boolean;
  className?: string;
  tone?: "default" | "dark";
  children: ReactNode;
}) {
  const id = anchorOf(sectionKey);
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn(
        "scroll-mt-24",
        tone === "dark"
          ? "bg-linear-to-br from-[#2a0716] via-brand-wine-dark to-brand-wine text-white"
          : cn("border-t", shaded && "bg-card/60"),
      )}
    >
      <div className={cn("mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-24", className)}>{children}</div>
    </section>
  );
}

function SectionHeading({
  sectionKey,
  site,
  tone = "default",
  className,
}: {
  sectionKey: SiteSectionKey;
  site: SiteContent;
  tone?: "default" | "dark";
  className?: string;
}) {
  const { eyebrow, title, intro } = site[sectionKey];
  const id = anchorOf(sectionKey);
  return (
    <div className={cn("max-w-3xl space-y-3", className)}>
      {eyebrow && (
        <p
          className={cn(
            "text-sm font-semibold tracking-widest uppercase",
            tone === "dark" ? "text-[#ffb3c6]" : "text-brand-wine",
          )}
        >
          {eyebrow}
        </p>
      )}
      <h2 id={`${id}-title`} className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {toParagraphs(intro).map((p) => (
        <p key={p} className={cn("text-lg", tone === "dark" ? "text-white/80" : "text-muted-foreground")}>
          {p}
        </p>
      ))}
    </div>
  );
}

function Paragraphs({ text, className }: { text: string; className?: string }) {
  return toParagraphs(text).map((p) => (
    <p key={p} className={className}>
      {p}
    </p>
  ));
}

function IconBadge({ icon: Icon, tone = "wine" }: { icon: LucideIcon; tone?: "wine" | "blue" | "light" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-12 shrink-0 items-center justify-center rounded-2xl",
        tone === "wine" && "bg-brand-wine/10 text-brand-wine",
        tone === "blue" && "bg-brand-blue/10 text-brand-blue",
        tone === "light" && "bg-white text-brand-wine",
      )}
    >
      <Icon className="size-6" />
    </span>
  );
}

/** Grelha de números em destaque ("18–20%", "25"…). */
function FigureGrid({ items, className }: { items: SiteCard[]; className?: string }) {
  return (
    <div
      className={cn(
        "grid gap-4 sm:grid-cols-2",
        items.length % 3 === 0 ? "lg:grid-cols-3" : items.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-2",
        className,
      )}
    >
      {items.map((item, index) => (
        <article
          key={index}
          className="rounded-3xl border border-brand-wine/10 bg-brand-wine/[0.04] p-6 dark:bg-brand-wine/10"
        >
          <p className="text-2xl font-extrabold tracking-tight text-brand-red sm:text-3xl">{item.title}</p>
          <Paragraphs text={item.text} className="mt-2 text-sm text-muted-foreground sm:text-base" />
        </article>
      ))}
    </div>
  );
}

// ─── Secções ────────────────────────────────────────────────────────────────

function AboutSection({ site, shaded }: SectionProps) {
  const { about } = site;
  const hasQuote = about.quote !== "";
  return (
    <Section
      sectionKey="about"
      shaded={shaded}
      className={cn("grid gap-10", hasQuote && "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center")}
    >
      <div className="space-y-5">
        <SectionHeading sectionKey="about" site={site} />
        <Paragraphs text={about.lead} className="text-lg text-foreground/90" />
        <Paragraphs text={about.body} className="text-muted-foreground" />
      </div>
      {hasQuote && (
        <figure className="flex flex-col justify-between gap-6 rounded-3xl bg-linear-to-br from-[#4a0d2c] via-brand-wine-dark to-brand-wine p-8 text-white shadow-sm sm:p-10">
          <blockquote className="text-2xl leading-snug font-semibold text-balance sm:text-3xl">“{about.quote}”</blockquote>
          {about.quoteCaption && <figcaption className="text-sm text-white/75">{about.quoteCaption}</figcaption>}
        </figure>
      )}
    </Section>
  );
}

function PillarsSection({ site, shaded }: SectionProps) {
  const { pillars } = site;
  return (
    <Section sectionKey="pillars" shaded={shaded} className="space-y-10">
      <SectionHeading sectionKey="pillars" site={site} />
      <div className={cn("grid gap-5", pillars.items.length > 1 && "md:grid-cols-2", pillars.items.length > 2 && "lg:grid-cols-3")}>
        {pillars.items.map((item, index) => (
          <article key={index} className="space-y-4 rounded-3xl border bg-card p-7 shadow-xs">
            <IconBadge icon={iconAt("pillars", index)} />
            <h3 className="text-2xl font-bold">{item.title}</h3>
            <Paragraphs text={item.text} className="text-lg text-muted-foreground" />
          </article>
        ))}
      </div>
      {pillars.values.length > 0 && (
        <div className="space-y-5">
          {pillars.valuesTitle && <h3 className="text-xl font-bold">{pillars.valuesTitle}</h3>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pillars.values.map((value, index) => (
              <article key={index} className="flex gap-4 rounded-2xl border bg-background/60 p-5">
                <IconBadge icon={iconAt("values", index)} />
                <div className="space-y-1">
                  <h4 className="font-semibold">{value.title}</h4>
                  <Paragraphs text={value.text} className="text-sm text-muted-foreground" />
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </Section>
  );
}

function ActionsSection({ site, shaded }: SectionProps) {
  const { actions } = site;
  return (
    <Section sectionKey="actions" shaded={shaded} className="space-y-10">
      <SectionHeading sectionKey="actions" site={site} />
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {actions.items.map((item, index) => (
          <article key={index} className="flex gap-4 rounded-3xl border bg-card p-6 shadow-xs">
            <IconBadge icon={iconAt("actions", index)} tone="blue" />
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold">{item.title}</h3>
              <Paragraphs text={item.text} className="text-muted-foreground" />
            </div>
          </article>
        ))}
      </div>
      {actions.ctaTitle && (
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-linear-to-r from-brand-blue to-[#0b3f7a] p-8 text-white sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h3 className="text-2xl font-bold">{actions.ctaTitle}</h3>
            {actions.ctaText && <p className="text-white/85">{actions.ctaText}</p>}
          </div>
          {actions.ctaButton && site.contacts.visible && (
            <a
              href={`#${anchorOf("contacts")}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-brand-blue transition-colors hover:bg-white/90"
            >
              {actions.ctaButton} <ArrowRightIcon className="size-4" />
            </a>
          )}
        </div>
      )}
    </Section>
  );
}

function FiguresSection({ sectionKey, site, shaded }: SectionProps & { sectionKey: "figures" | "results" }) {
  const section = site[sectionKey];
  return (
    <Section sectionKey={sectionKey} shaded={shaded} className="space-y-10">
      <SectionHeading sectionKey={sectionKey} site={site} />
      <FigureGrid items={section.items} />
      {section.note && <Paragraphs text={section.note} className="max-w-4xl text-sm text-muted-foreground" />}
    </Section>
  );
}

function FocusSection({ site }: SectionProps) {
  const { focus } = site;
  return (
    <Section sectionKey="focus" shaded={false} tone="dark" className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <SectionHeading sectionKey="focus" site={site} tone="dark" />
      <ul className="space-y-4">
        {focus.items.map((item, index) => {
          const Icon = iconAt("focus", index);
          return (
            <li key={index} className="flex gap-4 rounded-2xl bg-white/8 p-5 ring-1 ring-white/15">
              <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-brand-wine">
                <Icon className="size-6" />
              </span>
              <div className="space-y-1">
                <h3 className="font-semibold">{item.title}</h3>
                <Paragraphs text={item.text} className="text-white/80" />
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function ProgrammeSection({ site, shaded }: SectionProps) {
  const { programme } = site;
  return (
    <Section sectionKey="programme" shaded={shaded} className="space-y-12">
      <SectionHeading sectionKey="programme" site={site} />
      <ol className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {programme.items.map((item, index) => (
          <li key={index} className="space-y-3 rounded-3xl border bg-card p-6 shadow-xs">
            <div className="flex items-center gap-3">
              <IconBadge icon={iconAt("programme", index)} />
              <h3 className="text-lg font-bold">
                <span className="text-brand-red">{index + 1}.</span> {item.title}
              </h3>
            </div>
            <Paragraphs text={item.text} className="text-muted-foreground" />
          </li>
        ))}
      </ol>
      {programme.goals.length > 0 && (
        <div className="space-y-5">
          {programme.goalsTitle && <h3 className="text-2xl font-bold">{programme.goalsTitle}</h3>}
          <FigureGrid items={programme.goals} />
        </div>
      )}
      {programme.note && <Paragraphs text={programme.note} className="max-w-4xl text-sm text-muted-foreground" />}
    </Section>
  );
}

function PartnersSection({ site, shaded }: SectionProps) {
  const { partners } = site;
  return (
    <Section sectionKey="partners" shaded={shaded} className="space-y-10">
      <SectionHeading sectionKey="partners" site={site} />
      <ul className="grid gap-x-10 gap-y-6 md:grid-cols-2">
        {partners.items.map((item, index) => (
          <li key={index} className="flex gap-4">
            <IconBadge icon={iconAt("partners", index)} />
            <div className="space-y-1">
              <h3 className="font-semibold">{item.title}</h3>
              <Paragraphs text={item.text} className="text-muted-foreground" />
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function VolunteerSection({ site, shaded }: SectionProps) {
  const { volunteer } = site;
  return (
    <Section sectionKey="volunteer" shaded={shaded} className="space-y-10">
      <div className="space-y-6">
        <SectionHeading sectionKey="volunteer" site={site} />
        {volunteer.ctaButton && site.contacts.visible && (
          <a
            href={`#${anchorOf("contacts")}`}
            className="inline-flex items-center gap-2 rounded-full bg-brand-wine px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-wine-dark"
          >
            {volunteer.ctaButton} <ArrowRightIcon className="size-4" />
          </a>
        )}
      </div>
      {volunteer.items.length > 0 && (
        <div className="space-y-5">
          {volunteer.itemsTitle && <h3 className="text-xl font-bold">{volunteer.itemsTitle}</h3>}
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {volunteer.items.map((item, index) => (
              <li key={index} className="flex gap-4 rounded-2xl border bg-background/60 p-5">
                <IconBadge icon={iconAt("volunteer", index)} />
                <div className="space-y-1">
                  <h4 className="font-semibold">{item.title}</h4>
                  <Paragraphs text={item.text} className="text-sm text-muted-foreground" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

function SupportSection({ site, shaded }: SectionProps) {
  const { support } = site;
  const rows = [
    { label: "Conta", value: support.account },
    { label: "IBAN", value: support.iban },
  ].filter((row) => row.value !== "");
  return (
    <Section sectionKey="support" shaded={shaded} className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
      <SectionHeading sectionKey="support" site={site} />
      {(rows.length > 0 || support.note) && (
        <div className="space-y-5 rounded-3xl border bg-card p-6 shadow-xs sm:p-8">
          {rows.length > 0 && (
            <div className="flex gap-4">
              <IconBadge icon={LandmarkIcon} tone="blue" />
              <dl className="min-w-0 space-y-3">
                {rows.map((row) => (
                  <div key={row.label}>
                    <dt className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">{row.label}</dt>
                    <dd className="font-mono text-lg font-semibold break-all select-all sm:text-xl">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {support.note && (
            <div className={cn(rows.length > 0 && "border-t pt-4")}>
              <Paragraphs text={support.note} className="text-sm text-muted-foreground" />
            </div>
          )}
        </div>
      )}
    </Section>
  );
}

function StatutesSection({ site, shaded }: SectionProps) {
  const { statutes } = site;
  return (
    <Section sectionKey="statutes" shaded={shaded} className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="space-y-6">
        <SectionHeading sectionKey="statutes" site={site} />
        {statutes.documentUrl && (
          <a
            href={statutes.documentUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-3 rounded-2xl border bg-card px-5 py-4 font-semibold shadow-xs transition-colors hover:border-brand-wine/40 hover:bg-brand-wine/5"
          >
            <span aria-hidden className="flex size-10 items-center justify-center rounded-xl bg-brand-red/10 text-brand-red">
              <FileTextIcon className="size-5" />
            </span>
            {statutes.documentLabel}
            <ArrowRightIcon className="size-4 text-muted-foreground" />
          </a>
        )}
      </div>
      {statutes.items.length > 0 && (
        <dl className="grid gap-4 sm:grid-cols-2">
          {statutes.items.map((item, index) => {
            const Icon = iconAt("statutes", index);
            return (
              <div key={index} className="space-y-2 rounded-2xl border bg-background/60 p-5">
                <dt className="flex items-center gap-2 font-semibold">
                  <Icon aria-hidden className="size-4 text-brand-wine" />
                  {item.title}
                </dt>
                <dd>
                  <Paragraphs text={item.text} className="text-sm text-muted-foreground" />
                </dd>
              </div>
            );
          })}
        </dl>
      )}
    </Section>
  );
}

function ContactsSection({ site, shaded }: SectionProps) {
  return (
    <Section sectionKey="contacts" shaded={shaded} className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
      <SectionHeading sectionKey="contacts" site={site} />
      <Suspense fallback={<SiteContactsSkeleton />}>
        <SiteContacts />
      </Suspense>
    </Section>
  );
}
