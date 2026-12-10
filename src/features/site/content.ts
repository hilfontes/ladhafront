import { z } from "zod";

/**
 * Conteúdo do site público (página inicial e login).
 * Os textos e os nomes do menu são editados em Configurações → Organização
 * (GET /settings/site); os contactos também vêm da API. Os valores abaixo são
 * o recurso quando a API não responde.
 */

export interface SiteSlide {
  src: string;
  alt: string;
}

/** Banners do carrossel (gerados por scripts/generate-site-banners.cjs). */
export const SITE_SLIDES: SiteSlide[] = [
  {
    src: "/site/banner-seminario.jpg",
    alt: "Seminário de Formação em Hematologia, Benguela 2026, de 03 a 06 de Novembro no Hospital Geral de Benguela: capacitação em diagnóstico e manejo da hemofilia e outras coagulopatias. Diagnosticar é cuidar!",
  },
  {
    src: "/site/banner-palestra.jpg",
    alt: "Palestra online «Sangramento em Mulher» — quando o sangramento não é normal: desafios na abordagem das mulheres com distúrbios hemorrágicos. 25 de Novembro às 18h30, via Zoom, inscrição gratuita. Palestrante: Feliciano Mangovo, médico especialista em Hematologia e TMO.",
  },
];

// ─── Textos editáveis (UC-19) ───────────────────────────────────────────────

const sectionSchema = z.object({
  visible: z.boolean(),
  menuLabel: z.string(),
  eyebrow: z.string(),
  title: z.string(),
});
const cardSchema = z.object({ title: z.string(), text: z.string() });

export const SITE_MAX_CARDS = 6;

export const siteContentSchema = z.object({
  tagline: z.string(),
  hero: z.object({
    title: z.string(),
    text: z.string(),
    primaryButton: z.string(),
    secondaryButton: z.string(),
  }),
  about: sectionSchema.extend({
    lead: z.string(),
    body: z.string(),
    quote: z.string(),
    quoteCaption: z.string(),
  }),
  pillars: sectionSchema.extend({ items: z.array(cardSchema) }),
  actions: sectionSchema.extend({
    items: z.array(cardSchema),
    ctaTitle: z.string(),
    ctaText: z.string(),
    ctaButton: z.string(),
  }),
  contacts: sectionSchema.extend({ text: z.string() }),
});

export type SiteContent = z.infer<typeof siteContentSchema>;
export type SiteCard = z.infer<typeof cardSchema>;

/** As quatro secções da página, pela ordem em que aparecem (e no menu). */
export const SITE_SECTIONS = [
  { key: "about", anchor: "quem-somos" },
  { key: "pillars", anchor: "missao" },
  { key: "actions", anchor: "o-que-fazemos" },
  { key: "contacts", anchor: "contactos" },
] as const;

export type SiteSectionKey = (typeof SITE_SECTIONS)[number]["key"];

/** Igual aos textos de origem da API (backend/src/shared/domain/settings.ts). */
export const DEFAULT_SITE_CONTENT: SiteContent = {
  tagline: "Diagnosticar é cuidar!",
  hero: {
    title: "Liga dos Amigos de Doentes *Hematológicos* de Angola",
    text: "Apoiamos as pessoas com doenças do sangue e as suas famílias, e trabalhamos com os profissionais de saúde por um diagnóstico mais precoce em todo o país.",
    primaryButton: "Conheça a LADHA",
    secondaryButton: "Área reservada",
  },
  about: {
    visible: true,
    menuLabel: "Quem somos",
    eyebrow: "A associação",
    title: "Quem somos",
    lead: "A LADHA — Liga dos Amigos de Doentes Hematológicos de Angola — é uma associação sem fins lucrativos que reúne doentes, familiares, profissionais de saúde e amigos em torno de uma causa comum: melhorar a vida das pessoas com doenças do sangue em Angola.",
    body: "Com sede no Hospital Pediátrico David Bernardino, em Luanda, acompanhamos crianças e adultos com hemofilia, outras coagulopatias, anemias e demais doenças hematológicas, e apoiamos as suas famílias ao longo do tratamento.\n\nPromovemos formação para profissionais de saúde, palestras para a comunidade e acções de sensibilização em todo o país, porque um diagnóstico precoce muda o curso da doença.",
    quote: "Um diagnóstico precoce muda o curso da doença. Por isso, diagnosticar é cuidar.",
    quoteCaption: "LADHA · Sede no Hospital Pediátrico David Bernardino, Luanda",
  },
  pillars: {
    visible: true,
    menuLabel: "Missão",
    eyebrow: "O que nos move",
    title: "Missão, visão e valores",
    items: [
      {
        title: "Missão",
        text: "Apoiar os doentes hematológicos e as suas famílias, promovendo o diagnóstico precoce, o acesso ao tratamento e a defesa dos seus direitos.",
      },
      {
        title: "Visão",
        text: "Uma Angola onde todas as pessoas com doenças do sangue são diagnosticadas a tempo e vivem com dignidade e qualidade de vida.",
      },
      {
        title: "Valores",
        text: "Solidariedade, humanização do cuidado, rigor científico, transparência e trabalho em rede com hospitais, profissionais e comunidade.",
      },
    ],
  },
  actions: {
    visible: true,
    menuLabel: "O que fazemos",
    eyebrow: "Actividades",
    title: "O que fazemos",
    items: [
      {
        title: "Formação",
        text: "Seminários e cursos para médicos, enfermeiros e técnicos de laboratório sobre diagnóstico e manejo das doenças do sangue.",
      },
      {
        title: "Sensibilização",
        text: "Palestras abertas e campanhas para ajudar a reconhecer os sinais de alerta e procurar ajuda a tempo.",
      },
      {
        title: "Apoio às famílias",
        text: "Acompanhamento, orientação e encaminhamento de doentes e familiares durante o tratamento.",
      },
    ],
    ctaTitle: "Junte-se à LADHA",
    ctaText: "Torne-se associado e ajude-nos a chegar a mais doentes e famílias.",
    ctaButton: "Fale connosco",
  },
  contacts: {
    visible: true,
    menuLabel: "Contactos",
    eyebrow: "Fale connosco",
    title: "Contactos",
    text: "Para se tornar associado, pedir apoio ou saber mais sobre as nossas actividades, visite-nos ou contacte-nos.",
  },
};

/** Parágrafos separados por uma linha em branco. */
export function toParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export const FALLBACK_CONTACTS = {
  name: "Liga dos Amigos de Doentes Hematológicos de Angola",
  address:
    "Sede: Hospital Pediátrico David Bernardino, Rua Amílcar Cabral, Distrito Urbano da Maianga, Luanda — C.P. 3335",
  phones: "222 39 15 45 / 14 42",
  fax: "222 39 18 36" as string | null,
  email: null as string | null,
};
