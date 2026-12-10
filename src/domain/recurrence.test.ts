import { describe, it, expect } from 'vitest';
import { advanceDue, firstDue, pendingDues, collectDues } from './recurrence';
import type { Recurring } from './types';

const base: Recurring = {
  id: 'r1', type: 'out', amount: 150000, categoryId: 'moradia', note: 'Aluguel',
  frequency: 'monthly', anchorDay: 31, nextDue: '2027-01-31', paused: false, createdAt: 0,
};

describe('advanceDue', () => {
  it('mensal dia 31 cai no último dia de fevereiro e volta ao 31', () => {
    const feb = advanceDue('2027-01-31', 'monthly', 31);
    expect(feb).toBe('2027-02-28');
    expect(advanceDue(feb, 'monthly', 31)).toBe('2027-03-31');
  });
  it('semanal soma 7 dias', () => expect(advanceDue('2026-12-28', 'weekly', 1)).toBe('2027-01-04'));
  it('anual 29/02 vira 28/02 em ano não bissexto', () =>
    expect(advanceDue('2028-02-29', 'yearly', 29, 2)).toBe('2029-02-28'));
  it('dezembro vira janeiro do ano seguinte', () =>
    expect(advanceDue('2026-12-15', 'monthly', 15)).toBe('2027-01-15'));
});

describe('firstDue', () => {
  it('mensal: mesmo mês se o dia ainda não passou', () =>
    expect(firstDue('2026-12-10', 'monthly', 15)).toBe('2026-12-15'));
  it('mensal: mês seguinte se o dia já passou', () =>
    expect(firstDue('2026-12-20', 'monthly', 15)).toBe('2027-01-15'));
  it('mensal: hoje conta', () => expect(firstDue('2026-12-15', 'monthly', 15)).toBe('2026-12-15'));
  it('semanal: a própria data', () => expect(firstDue('2026-12-10', 'weekly', 1)).toBe('2026-12-10'));
  it('anual', () => expect(firstDue('2026-12-10', 'yearly', 5, 3)).toBe('2027-03-05'));
});

describe('pendingDues', () => {
  it('atrasada 3 meses gera 3 vencidas', () => {
    const r = { ...base, anchorDay: 10, nextDue: '2026-09-10' };
    const dues = pendingDues(r, '2026-12-01', 7);
    expect(dues.map(d => d.status)).toEqual(['overdue', 'overdue', 'overdue']);
    expect(dues[0].due).toBe('2026-09-10');
  });
  it('vence hoje e próximos dias', () => {
    const r = { ...base, frequency: 'weekly' as const, nextDue: '2026-12-10' };
    expect(pendingDues(r, '2026-12-10', 7)).toEqual([
      { due: '2026-12-10', status: 'today' },
      { due: '2026-12-17', status: 'upcoming' },
    ]);
  });
  it('fora do horizonte não aparece', () =>
    expect(pendingDues({ ...base, nextDue: '2027-01-31' }, '2026-12-10', 7)).toEqual([]));
  it('pausada não aparece', () =>
    expect(pendingDues({ ...base, nextDue: '2026-12-01', paused: true }, '2026-12-10', 7)).toEqual([]));
  it('para no fim', () =>
    expect(pendingDues({ ...base, anchorDay: 1, nextDue: '2026-11-01', endDate: '2026-11-30' }, '2026-12-10', 7)).toHaveLength(1));
});

describe('collectDues', () => {
  it('ordena por data, só o mais antigo de cada recorrente pode ser pago, conta atrasadas', () => {
    const a = { ...base, id: 'a', anchorDay: 10, nextDue: '2026-11-10' };
    const b = { ...base, id: 'b', anchorDay: 12, nextDue: '2026-12-12' };
    const { dues, overdue } = collectDues([a, b], '2026-12-10', 7);
    expect(dues.map(d => [d.rec.id, d.due, d.payable])).toEqual([
      ['a', '2026-11-10', true], ['a', '2026-12-10', false], ['b', '2026-12-12', true],
    ]);
    expect(overdue).toBe(1);
  });
});
