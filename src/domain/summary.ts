import { inRange, type Range } from './dates';
import type { Entry } from './types';

export interface Summary {
  inCents: number;
  outCents: number;
  balance: number;
  /** só saídas, maior primeiro */
  byCategory: { categoryId: string; cents: number }[];
}

export function summarize(entries: Entry[], range: Range): Summary {
  let inCents = 0, outCents = 0;
  const byCat = new Map<string, number>();
  for (const e of entries) {
    if (!inRange(e.date, range)) continue;
    if (e.type === 'in') inCents += e.amount;
    else {
      outCents += e.amount;
      byCat.set(e.categoryId, (byCat.get(e.categoryId) ?? 0) + e.amount);
    }
  }
  const byCategory = [...byCat].map(([categoryId, cents]) => ({ categoryId, cents })).sort((a, b) => b.cents - a.cents);
  return { inCents, outCents, balance: inCents - outCents, byCategory };
}

export interface DayGroup { date: string; total: number; items: Entry[] }

/** Agrupa por dia (mais recente primeiro); total = entradas − saídas do dia. */
export function groupByDay(entries: Entry[]): DayGroup[] {
  const map = new Map<string, Entry[]>();
  for (const e of entries) map.set(e.date, [...(map.get(e.date) ?? []), e]);
  return [...map]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([date, items]) => ({
      date,
      items: items.sort((a, b) => b.createdAt - a.createdAt),
      total: items.reduce((s, e) => s + (e.type === 'in' ? e.amount : -e.amount), 0),
    }));
}
