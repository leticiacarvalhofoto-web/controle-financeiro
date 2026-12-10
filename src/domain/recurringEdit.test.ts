import { describe, it, expect } from 'vitest';
import { recurringChanges } from './recurringEdit';
import type { Recurring } from './types';

const rec: Recurring = {
  id: 'r', type: 'out', amount: 150000, categoryId: 'moradia', note: 'Aluguel',
  frequency: 'monthly', anchorDay: 31, nextDue: '2027-02-28', paused: false, createdAt: 0,
};
const form = { amount: 160000, note: 'Aluguel', categoryId: 'moradia', frequency: 'monthly' as const, nextDue: '2027-02-28', endDate: '', paused: false };

describe('recurringChanges', () => {
  it('mudar só o valor mantém o dia 31', () => {
    const c = recurringChanges(rec, form, '2027-02-01');
    expect(c.anchorDay).toBe(31);
    expect(c.amount).toBe(160000);
  });
  it('mudar a data muda o dia', () =>
    expect(recurringChanges(rec, { ...form, nextDue: '2027-03-05' }, '2027-02-01').anchorDay).toBe(5));
  it('despausar com vencimentos passados pula para o próximo a partir de hoje', () => {
    const paused = { ...rec, paused: true, anchorDay: 10, nextDue: '2026-08-10' };
    const c = recurringChanges(paused, { ...form, nextDue: '2026-08-10', paused: false }, '2026-12-11');
    expect(c.nextDue).toBe('2027-01-10');
    expect(c.anchorDay).toBe(10);
  });
});
