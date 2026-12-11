import type {
  ClinicalSeverity,
  GuardianRelationship,
  InactivationCause,
  MemberCauseLink,
  MemberCondition,
  MemberDuesStatus,
  MemberOccupation,
  MemberStatus,
} from "./schemas/member.schema";

export const MEMBER_STATUS_LABEL: Record<MemberStatus, string> = {
  ACTIVE: "Activo",
  SUSPENDED: "Suspenso",
  INACTIVE: "Inactivo",
};

/** Verbo da acção que leva a cada estado (modal "Alterar estado"). */
export const MEMBER_STATUS_ACTION: Record<MemberStatus, string> = {
  ACTIVE: "Reactivar",
  SUSPENDED: "Suspender",
  INACTIVE: "Inactivar",
};

export const OCCUPATION_LABEL: Record<MemberOccupation, string> = {
  WORKER: "Trabalhador",
  STUDENT: "Estudante",
  OTHER: "Outro",
};

/** Classificação clínica (do mais para o menos grave). */
export const CLINICAL_SEVERITIES: ClinicalSeverity[] = ["SEVERE", "MODERATE", "MILD"];
export const CLINICAL_SEVERITY_LABEL: Record<ClinicalSeverity, string> = {
  SEVERE: "Grave",
  MODERATE: "Moderada",
  MILD: "Ligeira",
};

export const CONDITION_LABEL: Record<MemberCondition, string> = {
  HEMOPHILIA_A: "Hemofilia A",
  HEMOPHILIA_B: "Hemofilia B",
  SICKLE_CELL: "Drepanocitose",
  VON_WILLEBRAND: "Doença de Von Willebrand",
};

export const CAUSE_LINK_LABEL: Record<MemberCauseLink, string> = {
  HEMOPHILIA_A: "Doente — Hemofilia A",
  HEMOPHILIA_B: "Doente — Hemofilia B",
  SICKLE_CELL: "Doente — Drepanocitose",
  VON_WILLEBRAND: "Doente — Von Willebrand",
  FAMILY_HEMOPHILIA: "Familiar de hemofílico",
  FAMILY_SICKLE_CELL: "Familiar de drepanocitose",
  FRIEND: "Amigo da LADHA",
};

export const DUES_STATUS_LABEL: Record<MemberDuesStatus, string> = {
  UP_TO_DATE: "Em dia",
  IN_ARREARS: "Em atraso",
  JOINING_FEE_DUE: "Jóia por pagar",
};

export const GUARDIAN_RELATIONSHIP_LABEL: Record<GuardianRelationship, string> = {
  FATHER: "Pai",
  MOTHER: "Mãe",
  TUTOR: "Tutor",
  OTHER: "Outro",
};

export const INACTIVATION_CAUSE_LABEL: Record<InactivationCause, string> = {
  WITHDRAWAL: "Desistência",
  DEATH: "Falecimento",
  EXCLUSION: "Exclusão",
  OTHER: "Outra",
};

/** Nacionalidades mais frequentes primeiro; a lista completa vem a seguir. */
const COMMON_NATIONALITIES = ["AO", "PT", "BR", "CD", "CG", "NA", "ZA", "ZM", "CV", "ST", "MZ", "GW"];
const ALL_REGION_CODES =
  "AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PS PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW".split(
    " ",
  );

export interface NationalityOption {
  code: string;
  label: string;
}

/** Nacionalidade: AO → "Angolana" (como na ficha em papel); outros → nome do país. */
export function nationalityLabel(code: string): string {
  if (code === "AO") return "Angolana";
  try {
    return new Intl.DisplayNames(["pt"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export interface NationalityOptions {
  common: NationalityOption[];
  others: NationalityOption[];
}

/** Chamar no servidor e passar ao formulário (ver MemberForm). */
export function nationalityOptions(): NationalityOptions {
  const toOption = (code: string) => ({ code, label: nationalityLabel(code) });
  const others = ALL_REGION_CODES.filter((code) => !COMMON_NATIONALITIES.includes(code))
    .map(toOption)
    .sort((a, b) => a.label.localeCompare(b.label, "pt"));
  return { common: COMMON_NATIONALITIES.map(toOption), others };
}

/** Limites do UC-01 (validados também no servidor). */
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export const MAX_SIGNED_FORM_BYTES = 5 * 1024 * 1024;
export const MEMBERS_PAGE_SIZE = 20;
