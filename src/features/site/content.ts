import { z } from "zod";

import { activityCategorySchema, activityStatusSchema } from "@/features/activities/schemas/activity.schema";

/**
 * Conteúdo do site público (página inicial e login).
 * Os textos e os nomes do menu são editados em Configurações → Organização
 * (GET /settings/site); os contactos também vêm da API. Os valores abaixo são
 * o recurso quando a API não responde.
 */

/**
 * Fundo do primeiro slide da página inicial (título e botões por cima).
 * Imagem: "a group of red blood cells in a vein", de digitale.de, no Unsplash
 * (https://unsplash.com/photos/S7-nZGW4-N8), sob a Licença Unsplash (uso livre).
 */
export const HERO_IMAGE = "/site/hero-globulos.jpg";


/** GET /activities/carousel — actividades do carrossel do site público. */
export const publicActivitySchema = z.object({
  id: z.string(),
  title: z.string(),
  category: activityCategorySchema,
  description: z.string(),
  startsAt: z.string().nullable(),
  endsAt: z.string().nullable(),
  location: z.string(),
  city: z.string(),
  posterUrl: z.string(),
  status: activityStatusSchema,
});
export type PublicActivity = z.infer<typeof publicActivitySchema>;

/** Próxima ou em curso (ainda não terminou). */
export const isUpcomingActivity = (activity: PublicActivity) => activity.status !== "COMPLETED";

/** "Local · Cidade" (sem repetir a cidade quando já faz parte do local). */
export function activityPlace(activity: PublicActivity): string {
  if (!activity.city || activity.location.includes(activity.city)) return activity.location;
  return activity.location ? `${activity.location} · ${activity.city}` : activity.city;
}

// ─── Textos editáveis (UC-19) ───────────────────────────────────────────────

const sectionSchema = z.object({
  visible: z.boolean(),
  inMenu: z.boolean(),
  menuLabel: z.string(),
  eyebrow: z.string(),
  title: z.string(),
  intro: z.string(),
});
const cardSchema = z.object({ title: z.string(), text: z.string() });
const cards = z.array(cardSchema);

export const SITE_MAX_CARDS = 6;
/** As qualidades do voluntário são sete no texto de origem. */
export const SITE_MAX_VOLUNTEER_CARDS = 8;

export const siteContentSchema = z.object({
  tagline: z.string(),
  hero: z.object({
    title: z.string(),
    text: z.string(),
    primaryButton: z.string(),
    secondaryButton: z.string(),
  }),
  about: sectionSchema.extend({ lead: z.string(), body: z.string(), quote: z.string(), quoteCaption: z.string() }),
  pillars: sectionSchema.extend({ items: cards, valuesTitle: z.string(), values: cards }),
  actions: sectionSchema.extend({ items: cards, ctaTitle: z.string(), ctaText: z.string(), ctaButton: z.string() }),
  figures: sectionSchema.extend({ items: cards, note: z.string() }),
  results: sectionSchema.extend({ items: cards, note: z.string() }),
  focus: sectionSchema.extend({ items: cards }),
  programme: sectionSchema.extend({ items: cards, goalsTitle: z.string(), goals: cards, note: z.string() }),
  partners: sectionSchema.extend({ items: cards }),
  volunteer: sectionSchema.extend({ itemsTitle: z.string(), items: cards, ctaButton: z.string() }),
  support: sectionSchema.extend({ account: z.string(), iban: z.string(), note: z.string() }),
  statutes: sectionSchema.extend({ items: cards, documentLabel: z.string(), documentUrl: z.string() }),
  contacts: sectionSchema,
});

export type SiteContent = z.infer<typeof siteContentSchema>;
export type SiteSection = z.infer<typeof sectionSchema>;
export type SiteCard = z.infer<typeof cardSchema>;

/** Secções pela ordem em que aparecem na página (e no menu), com a âncora e o nome. */
export const SITE_SECTIONS = [
  { key: "about", anchor: "quem-somos", name: "Quem somos" },
  { key: "pillars", anchor: "missao", name: "Missão, visão e valores" },
  { key: "actions", anchor: "o-que-fazemos", name: "O que fazemos" },
  { key: "figures", anchor: "em-numeros", name: "As doenças do sangue em números" },
  { key: "results", anchor: "resultados", name: "Resultados alcançados" },
  { key: "focus", anchor: "anemia-falciforme", name: "Anemia falciforme" },
  { key: "programme", anchor: "programa", name: "Programa e metas até 2028" },
  { key: "partners", anchor: "parcerias", name: "Parcerias e redes" },
  { key: "volunteer", anchor: "voluntariado", name: "Como ser voluntário" },
  { key: "support", anchor: "como-apoiar", name: "Como apoiar" },
  { key: "statutes", anchor: "estatutos", name: "Estatutos" },
  { key: "contacts", anchor: "contactos", name: "Contactos" },
] as const;

export type SiteSectionKey = (typeof SITE_SECTIONS)[number]["key"];

const section = (
  menuLabel: string,
  eyebrow: string,
  title: string,
  opts: { inMenu?: boolean; intro?: string } = {},
): SiteSection => ({
  visible: true,
  inMenu: opts.inMenu ?? true,
  menuLabel,
  eyebrow,
  title,
  intro: opts.intro ?? '',
});

const card = (title: string, text: string): SiteCard => ({ title, text });

/** Igual aos textos de origem da API (backend/src/shared/domain/site-content.ts). */
export const DEFAULT_SITE_CONTENT: SiteContent = {
  tagline: 'Diagnosticar é cuidar!',
  hero: {
    title:
      'Ao lado das pessoas com *hemofilia*, outras coagulopatias e *anemia falciforme*',
    text: 'A LADHA é uma associação cívica sem fins lucrativos, de âmbito nacional, que apoia os doentes hematológicos e as suas famílias e trabalha por um diagnóstico precoce em todo o país.',
    primaryButton: 'Conheça a LADHA',
    secondaryButton: 'Área reservada',
  },
  about: {
    ...section('Quem somos', 'A associação', 'Quem somos'),
    lead: 'A LADHA — Liga dos Amigos de Doentes Hematológicos de Angola — é uma associação cívica sem fins lucrativos, de âmbito nacional, constituída nos termos da Lei n.º 6/12 (Lei das Associações Privadas), com sede no Hospital Pediátrico David Bernardino, em Luanda.',
    body: 'Somos doentes e famílias a servir doentes e famílias. Acompanhamos crianças e adultos com hemofilia, outras coagulopatias e anemia falciforme, e trabalhamos com o Ministério da Saúde, os hospitais e as redes internacionais para que o diagnóstico e o tratamento cheguem a todo o país.\n\nPelos nossos Estatutos, a Presidência alterna entre um doente com hemofilia e um doente com anemia falciforme.\n\nDirecção — mandato 2023–2028. Presidente: Kaunda da Gama.',
    quote:
      'Nenhuma criança angolana deve morrer por uma doença do sangue tratável.',
    quoteCaption: 'LADHA · Luanda',
  },
  pillars: {
    ...section('Missão', 'O que nos move', 'Missão, visão e valores'),
    items: [
      card(
        'Missão',
        'Promover o diagnóstico precoce, o acesso ao tratamento e a defesa dos direitos dos doentes hematológicos.',
      ),
      card(
        'Visão',
        'Uma Angola onde nenhuma criança morra por falta de diagnóstico ou tratamento de uma doença do sangue tratável.',
      ),
    ],
    valuesTitle: 'Os nossos valores',
    values: [
      card(
        'Doentes no centro',
        'Somos doentes e famílias a servir doentes e famílias.',
      ),
      card(
        'Rigor e transparência',
        'Prestação de contas aos membros e aos parceiros.',
      ),
      card(
        'Parceria',
        'Trabalho com o MINSA, os hospitais e as redes internacionais.',
      ),
      card(
        'Equidade',
        'Levar o diagnóstico e o tratamento para além de Luanda.',
      ),
    ],
  },
  actions: {
    ...section(
      'O que fazemos',
      'Hemofilia e coagulopatias',
      'O que temos feito',
    ),
    items: [
      card(
        'Apoio aos doentes e famílias',
        'Registo de membros, acompanhamento de casos, grupos de apoio e orientação para os serviços de saúde.',
      ),
      card(
        'Advocacia junto do MINSA',
        'Diálogo permanente pelas políticas de acesso ao factor de coagulação e pelo aumento do diagnóstico.',
      ),
      card(
        'Capacitação de profissionais',
        'Formações com hematologistas, enfermeiros, dentistas e técnicos de laboratório.',
      ),
      card(
        'Cooperação internacional',
        'Ligação às redes da hemofilia (WFH), ao programa de geminação com o Brasil e à coligação dos PALOP.',
      ),
      card(
        'Educação e sensibilização',
        'Dia Mundial da Hemofilia (17 de Abril), palestras, comunicação social e materiais educativos.',
      ),
      card(
        'Apoio ao diagnóstico',
        'Encaminhamento de casos suspeitos para testes de coagulação e busca activa de novos casos.',
      ),
    ],
    ctaTitle: 'Junte-se à LADHA',
    ctaText:
      'Torne-se associado e ajude-nos a chegar a mais doentes e famílias.',
    ctaButton: 'Fale connosco',
  },
  figures: {
    ...section(
      'Em números',
      'As doenças do sangue em Angola',
      'Um dos maiores desafios de saúde pública do país',
      { inMenu: false },
    ),
    items: [
      card(
        '18–20%',
        'da população é portadora do traço falciforme — mais de 3 milhões de angolanos.',
      ),
      card(
        '60–100 mil',
        'pessoas vivem com a doença falciforme; milhares de crianças nascem com ela todos os anos.',
      ),
      card(
        '> 1.000',
        'crianças morrem por ano; a maioria das não diagnosticadas não chega aos 5 anos.',
      ),
      card(
        '≈ 100',
        'pessoas com hemofilia diagnosticadas — uma pequena fracção dos mais de 2.000 casos estimados*.',
      ),
    ],
    note: '* Estimativa com base na prevalência internacional (1 em cada 10.000 homens). Fontes: MINSA e estudos publicados; dados a actualizar pela LADHA.',
  },
  results: {
    ...section('Resultados', 'Resultados', 'Resultados alcançados', {
      inMenu: false,
      intro:
        'Projecto trienal com a NNHF e o Instituto Hematológico Pediátrico Dra. Victória, desde 2025.',
    }),
    items: [
      card(
        '25',
        'profissionais de saúde formados em hemofilia com a equipa da UNICAMP (Brasil).',
      ),
      card(
        '40',
        'pessoas com hemofilia avaliadas — inibidores identificados em 20 casos.',
      ),
      card(
        '3',
        'países dos PALOP em coligação: Angola, Cabo Verde e Moçambique.',
      ),
      card(
        '8,5%',
        'meta da taxa de diagnóstico da hemofilia em Angola (partindo de 5,8%).',
      ),
    ],
    note: 'Advocacia em curso: reuniões com a 6.ª Comissão da Assembleia Nacional e o MINSA para incluir a hemofilia no plano estratégico nacional das doenças não transmissíveis; workshop regional de advocacia (Luanda, Agosto de 2025) sobre a sustentabilidade dos reagentes de diagnóstico; sensibilização nas escolas de Luanda.',
  },
  focus: {
    ...section('Anemia falciforme', 'A nova frente', 'Anemia falciforme', {
      inMenu: false,
      intro: 'Porque é que uma associação de hemofilia abraça a drepanocitose?',
    }),
    items: [
      card(
        'A doença genética mais frequente',
        'É a doença genética mais frequente em Angola — e a que mais mata crianças sem diagnóstico.',
      ),
      card(
        'Diagnóstico tardio',
        'O rastreio neonatal ainda não cobre o país e a electroforese é cara.',
      ),
      card(
        'Medicamentos que não chegam',
        'Os medicamentos essenciais — hidroxiureia, penicilina, ácido fólico — não chegam a todos.',
      ),
      card(
        'Está nos nossos Estatutos',
        'A Presidência alterna entre um doente com hemofilia e um doente com anemia falciforme (art. 28.º).',
      ),
    ],
  },
  programme: {
    ...section(
      'Programa',
      'Mandato 2023–2028 · execução 2026–2028',
      'Programa da área de anemia falciforme — cinco eixos',
      { inMenu: false },
    ),
    items: [
      card(
        'Diagnóstico precoce',
        'Campanhas de rastreio comunitário, parcerias com maternidades e advocacia pelo rastreio neonatal.',
      ),
      card(
        'Acesso ao tratamento',
        'Hidroxiureia e profilaxia na rede pública; fundo social de emergência para famílias carenciadas.',
      ),
      card(
        'Educação e apoio',
        'Escolas, igrejas, rádio e redes sociais; grupos de apoio a mães e cuidadores; aconselhamento genético.',
      ),
      card(
        'Advocacia',
        'Programa nacional da drepanocitose, registo nacional de doentes e diálogo regular com as autoridades.',
      ),
      card(
        'Capacitação',
        'Formação de voluntários e profissionais; expansão para novas províncias; parcerias internacionais.',
      ),
    ],
    goalsTitle: 'Metas até 2028',
    goals: [
      card('5.000', 'pessoas rastreadas em campanhas comunitárias'),
      card('500', 'novos doentes diagnosticados e encaminhados'),
      card('800', 'doentes registados e acompanhados'),
      card('300', 'famílias apoiadas pelo fundo social'),
      card('150', 'voluntários e profissionais formados'),
      card('3+', 'províncias com actividades regulares'),
    ],
    note: 'Monitorização: relatórios trimestrais, avaliação intermédia (2027) e final (2028), com recomendações para o mandato seguinte.',
  },
  partners: {
    ...section('Parcerias', 'Juntos chegamos mais longe', 'Parcerias e redes', {
      inMenu: false,
    }),
    items: [
      card(
        'Ministério da Saúde de Angola (MINSA)',
        'Políticas de acesso, rastreio neonatal e programa nacional.',
      ),
      card(
        'Instituto Hematológico Pediátrico Dra. Victória',
        'Co-parceiro do projecto NNHF; diagnóstico e consultas especializadas.',
      ),
      card(
        'Federação Mundial de Hemofilia (WFH)',
        'Programa de geminação Angola–Brasil (UNICAMP).',
      ),
      card(
        'Coligação PALOP / NNHF',
        'Angola, Cabo Verde e Moçambique — capacitação conjunta.',
      ),
      card(
        'Associações congéneres lusófonas e africanas',
        'Partilha de experiências e advocacia comum.',
      ),
      card(
        'Empresas, fundações e agências',
        'Financiamento das campanhas e do fundo social.',
      ),
    ],
  },
  volunteer: {
    ...section('Voluntariado', 'Voluntariado', 'Como ser voluntário', {
      intro:
        'Se quer ser voluntário na LADHA, dirija-se à sede da nossa instituição ou ligue para um dos nossos contactos, apresente-se como candidato a voluntário e solicite uma entrevista. Depois, preencha a Ficha de Inscrição de Voluntariado.',
    }),
    itemsTitle: 'O voluntário deve ser',
    items: [
      card(
        'Participativo',
        'Participar nas diferentes actividades e até nos próprios órgãos da instituição.',
      ),
      card('Comprometido', 'Comprometer-se com a causa que defende.'),
      card(
        'Capacitado / Formado',
        'O voluntário deve procurar formação para a actividade que irá desenvolver.',
      ),
      card(
        'Motivado',
        'Uma das características fundamentais para a continuidade do voluntariado.',
      ),
      card(
        'Disponível',
        'Para as tarefas a que se propõe, assim como para a formação e a participação.',
      ),
      card('Polivalente', 'A participação deve ser diversificada.'),
      card('Cooperativo', 'Cooperar e ser capaz de trabalhar em equipa.'),
    ],
    ctaButton: 'Quero ser voluntário',
  },
  support: {
    ...section('Apoiar', 'Donativos', 'Como apoiar', {
      inMenu: false,
      intro:
        'Pode apoiar a Liga dos Amigos de Doentes Hematológicos de Angola (LADHA) fazendo uma doação simbólica.',
    }),
    account: '2087400633001',
    iban: '000600000874006330153',
    note: 'A quota mínima é de 1.000 Kz.',
  },
  statutes: {
    ...section('Estatutos', 'Transparência', 'Os nossos Estatutos', {
      intro:
        'Os Estatutos regulam a organização e o funcionamento da LADHA, associação cívica de âmbito nacional e sem fins lucrativos, constituída nos termos da Lei n.º 6/12, de 18 de Janeiro (Lei das Associações Privadas).',
    }),
    items: [
      card(
        'Natureza e objectivos',
        'Associação filantrópica, independente de partidos e de instituições religiosas, que trabalha pelo acesso ao diagnóstico e ao tratamento, pela qualidade de vida e pela integração social dos doentes hematológicos (art. 2.º e 4.º).',
      ),
      card(
        'Membros',
        'Podem aderir pessoas singulares e colectivas a partir dos 14 anos. Há membros fundadores, efectivos e honorários (art. 5.º e 6.º).',
      ),
      card(
        'Direitos e deveres',
        'Participar nas actividades, eleger e ser eleito, ser informado e apoiado; cumprir os Estatutos e pagar pontualmente as quotas (art. 8.º e 9.º).',
      ),
      card(
        'Órgãos sociais',
        'Assembleia Geral, Direcção Executiva e Conselho Fiscal, eleitos para mandatos de cinco anos (art. 16.º).',
      ),
      card(
        'Direcção',
        'A Presidência e a Vice-Presidência cabem, de forma rotativa, a um doente com hemofilia e a um doente com anemia falciforme (art. 28.º).',
      ),
      card(
        'Receitas',
        'Jóias, quotas mensais, donativos, subsídios e outras receitas permitidas por lei; um fundo social apoia os membros (art. 40.º).',
      ),
    ],
    documentLabel: 'Ler os Estatutos completos (PDF)',
    documentUrl: '/docs/estatutos-ladha.pdf',
  },
  contacts: section('Contactos', 'Fale connosco', 'Contactos', {
    intro:
      'Para se tornar associado, pedir apoio ou saber mais sobre as nossas actividades, visite-nos ou contacte-nos.',
  }),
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
    "Sede: Hospital Pediátrico David Bernardino, Rua Amílcar Cabral, Distrito Urbano da Maianga, Luanda — C.P. 3067",
  phones: "222 39 15 45 / 14 42",
  fax: "222 39 18 36" as string | null,
  email: "ladha.angola@gmail.com" as string | null,
};
