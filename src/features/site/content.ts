/**
 * Conteúdo do site público (página inicial e login).
 * ⚠️ Textos institucionais PROVISÓRIOS — a validar pela Direcção da LADHA.
 * Os contactos vêm da API (Configurações → Organização); estes são o recurso
 * se a API não responder.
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

export const SITE_TAGLINE = "Diagnosticar é cuidar!";

export const ABOUT = {
  title: "Quem somos",
  lead: "A LADHA — Liga dos Amigos de Doentes Hematológicos de Angola — é uma associação sem fins lucrativos que reúne doentes, familiares, profissionais de saúde e amigos em torno de uma causa comum: melhorar a vida das pessoas com doenças do sangue em Angola.",
  paragraphs: [
    "Com sede no Hospital Pediátrico David Bernardino, em Luanda, acompanhamos crianças e adultos com hemofilia, outras coagulopatias, anemias e demais doenças hematológicas, e apoiamos as suas famílias ao longo do tratamento.",
    "Promovemos formação para profissionais de saúde, palestras para a comunidade e acções de sensibilização em todo o país, porque um diagnóstico precoce muda o curso da doença.",
  ],
};

export const PILLARS = [
  {
    key: "mission",
    title: "Missão",
    text: "Apoiar os doentes hematológicos e as suas famílias, promovendo o diagnóstico precoce, o acesso ao tratamento e a defesa dos seus direitos.",
  },
  {
    key: "vision",
    title: "Visão",
    text: "Uma Angola onde todas as pessoas com doenças do sangue são diagnosticadas a tempo e vivem com dignidade e qualidade de vida.",
  },
  {
    key: "values",
    title: "Valores",
    text: "Solidariedade, humanização do cuidado, rigor científico, transparência e trabalho em rede com hospitais, profissionais e comunidade.",
  },
] as const;

export const ACTIONS = [
  {
    key: "training",
    title: "Formação",
    text: "Seminários e cursos para médicos, enfermeiros e técnicos de laboratório sobre diagnóstico e manejo das doenças do sangue.",
  },
  {
    key: "awareness",
    title: "Sensibilização",
    text: "Palestras abertas e campanhas para ajudar a reconhecer os sinais de alerta e procurar ajuda a tempo.",
  },
  {
    key: "support",
    title: "Apoio às famílias",
    text: "Acompanhamento, orientação e encaminhamento de doentes e familiares durante o tratamento.",
  },
] as const;

export const FALLBACK_CONTACTS = {
  name: "Liga dos Amigos de Doentes Hematológicos de Angola",
  address:
    "Sede: Hospital Pediátrico David Bernardino, Rua Amílcar Cabral, Distrito Urbano da Maianga, Luanda — C.P. 3335",
  phones: "222 39 15 45 / 14 42",
  fax: "222 39 18 36" as string | null,
  email: null as string | null,
};
