export type PeriodKind = 'week' | 'month';
export interface Range { start: string; end: string }

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO (YYYY-MM-DD) -> Date em UTC meia-noite, para aritmética sem fuso. */
export function toUTC(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export function fromUTC(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Data de hoje no fuso do aparelho. */
export function todayISO(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function addDays(iso: string, n: number): string {
  const d = toUTC(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUTC(d);
}

export function daysInMonth(year: number, month1: number): number {
  return new Date(Date.UTC(year, month1, 0)).getUTCDate();
}

export function weekRange(iso: string): Range {
  const dow = (toUTC(iso).getUTCDay() + 6) % 7; // segunda = 0
  const start = addDays(iso, -dow);
  return { start, end: addDays(start, 6) };
}

export function monthRange(iso: string): Range {
  const [y, m] = iso.split('-').map(Number);
  return { start: `${y}-${pad(m)}-01`, end: `${y}-${pad(m)}-${pad(daysInMonth(y, m))}` };
}

export function rangeOf(kind: PeriodKind, iso: string): Range {
  return kind === 'week' ? weekRange(iso) : monthRange(iso);
}

/** Desloca o período; retorna o primeiro dia do período resultante. */
export function shiftPeriod(kind: PeriodKind, iso: string, delta: number): string {
  if (kind === 'week') return addDays(weekRange(iso).start, 7 * delta);
  const [y, m] = iso.split('-').map(Number);
  const total = y * 12 + (m - 1) + delta;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}-01`;
}

export function periodLabel(kind: PeriodKind, iso: string): string {
  if (kind === 'month') {
    const [y, m] = iso.split('-').map(Number);
    return `${MONTHS[m - 1]} de ${y}`;
  }
  const { start, end } = weekRange(iso);
  return `${formatDate(start).slice(0, 5)} a ${formatDate(end).slice(0, 5)}`;
}

export function inRange(iso: string, r: Range): boolean {
  return iso >= r.start && iso <= r.end;
}

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
/** "Hoje", "Ontem" ou "quarta, 09/12". */
export function friendlyDay(iso: string, today: string): string {
  if (iso === today) return 'Hoje';
  if (iso === addDays(today, -1)) return 'Ontem';
  if (iso === addDays(today, 1)) return 'Amanhã';
  return `${WEEKDAYS[toUTC(iso).getUTCDay()]}, ${formatDate(iso).slice(0, 5)}`;
}
