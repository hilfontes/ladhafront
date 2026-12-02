/**
 * Formatação para Angola (pt-AO) e fuso de Luanda (RN-06, RN-10).
 * Funções puras — usadas em Server e Client Components.
 */
const LOCALE = "pt-AO";
const TIME_ZONE = "Africa/Luanda";

const currencyFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "AOA",
});

const compactCurrencyFormatter = new Intl.NumberFormat(LOCALE, {
  maximumFractionDigits: 0,
});

/** 15000 → "15 000,00 Kz" */
export function formatKz(amount: number): string {
  return currencyFormatter.format(amount);
}

/** 15000 → "15 000 Kz" (sem cêntimos, para cartões e etiquetas) */
export function formatKzShort(amount: number): string {
  return `${compactCurrencyFormatter.format(amount)} Kz`;
}

/** "19 de novembro de 2026" */
export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, dateStyle: "long" }).format(new Date(iso));
}

/** "quinta-feira, 19 de novembro de 2026" */
export function formatFullDate(iso: string): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, dateStyle: "full" }).format(new Date(iso));
}

/** "14:35" */
export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** Chave do dia em Luanda (AAAA-MM-DD), para agrupar registos por dia. */
export function luandaDayKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

/** Intervalo de datas de uma actividade: "03 – 06 nov. 2026" ou "24 nov. 2026, 14:00". */
export function formatActivityDates(startsAtIso: string | null, endsAtIso: string | null): string {
  if (!startsAtIso) return "Data a anunciar";
  if (!endsAtIso) endsAtIso = startsAtIso;
  const sameDay = luandaDayKey(startsAtIso) === luandaDayKey(endsAtIso);
  const dayMonthYear = new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  if (sameDay) {
    return `${dayMonthYear.format(new Date(startsAtIso))}, ${formatTime(startsAtIso)}`;
  }
  const day = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: "2-digit" });
  return `${day.format(new Date(startsAtIso))} – ${dayMonthYear.format(new Date(endsAtIso))}`;
}

/** 0.625 → "63%" */
export function formatPercent(ratio: number): string {
  return new Intl.NumberFormat(LOCALE, { style: "percent", maximumFractionDigits: 0 }).format(ratio);
}

/** Nº de associado com 6 dígitos (UC-01): 103 → "000103" */
export function formatMemberNumber(memberNumber: number): string {
  return String(memberNumber).padStart(6, "0");
}

/** Iniciais para avatares: "Ana Paula Mendes" → "AM" */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** Data de hoje em Luanda (AAAA-MM-DD), com desvio opcional em dias. Chamar no servidor. */
export function luandaToday(offsetDays = 0): string {
  return luandaDayKey(new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000).toISOString());
}

/** "22/11/2026, 19:00" (Luanda). */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, dateStyle: "short", timeStyle: "short" }).format(
    new Date(iso),
  );
}

const LUANDA_OFFSET_MS = 60 * 60 * 1000;

/** ISO → valor de <input type="datetime-local"> em hora de Luanda ("2026-12-01T19:00"). */
export function isoToLuandaInput(iso: string | null): string {
  if (!iso) return "";
  return new Date(new Date(iso).getTime() + LUANDA_OFFSET_MS).toISOString().slice(0, 16);
}

/** Valor de <input type="datetime-local"> (hora de Luanda) → ISO com fuso (+01:00). */
export function luandaInputToIso(value: string): string | null {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? `${value}:00+01:00` : null;
}
