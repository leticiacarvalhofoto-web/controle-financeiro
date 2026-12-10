import { describe, it, expect } from 'vitest';
import { summarize, groupByDay } from './summary';
import { weekRange } from './dates';
import type { Entry } from './types';

const e = (id: string, type: 'in' | 'out', amount: number, categoryId: string, date: string): Entry =>
  ({ id, type, amount, categoryId, date, createdAt: 0 });

const entries = [
  e('1', 'out', 1000, 'mercado', '2026-12-29'),
  e('2', 'out', 500, 'lazer', '2027-01-02'),
  e('3', 'out', 3000, 'mercado', '2027-01-03'),
  e('4', 'in', 10000, 'salario', '2026-12-30'),
  e('5', 'out', 999, 'mercado', '2027-01-04'),
];

describe('summarize', () => {
  it('semana que cruza meses soma os dois lados', () => {
    const s = summarize(entries, weekRange('2026-12-31'));
    expect(s.inCents).toBe(10000);
    expect(s.outCents).toBe(4500);
    expect(s.balance).toBe(5500);
    expect(s.byCategory).toEqual([
      { categoryId: 'mercado', cents: 4000 },
      { categoryId: 'lazer', cents: 500 },
    ]);
  });
});

describe('groupByDay', () => {
  it('agrupa por dia, mais recente primeiro, com saldo do dia', () => {
    const g = groupByDay(entries.slice(0, 4));
    expect(g.map(d => d.date)).toEqual(['2027-01-03', '2027-01-02', '2026-12-30', '2026-12-29']);
    expect(g[2].total).toBe(10000);
    expect(g[0].total).toBe(-3000);
  });
});
