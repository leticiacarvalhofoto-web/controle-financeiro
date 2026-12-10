import { describe, it, expect } from 'vitest';
import { formatDate, addDays, weekRange, monthRange, shiftPeriod, periodLabel, inRange } from './dates';

describe('dates', () => {
  it('formata dd/mm/aaaa', () => expect(formatDate('2026-12-05')).toBe('05/12/2026'));
  it('soma dias cruzando ano', () => expect(addDays('2026-12-30', 3)).toBe('2027-01-02'));
  it('semana começa na segunda e cruza meses', () =>
    expect(weekRange('2026-12-31')).toEqual({ start: '2026-12-28', end: '2027-01-03' }));
  it('domingo pertence à semana anterior', () =>
    expect(weekRange('2026-12-13')).toEqual({ start: '2026-12-07', end: '2026-12-13' }));
  it('mês de fevereiro', () => expect(monthRange('2026-02-10')).toEqual({ start: '2026-02-01', end: '2026-02-28' }));
  it('volta um mês a partir do dia 31', () => expect(shiftPeriod('month', '2026-03-31', -1)).toBe('2026-02-01'));
  it('volta uma semana', () => expect(shiftPeriod('week', '2026-12-10', -1)).toBe('2026-11-30'));
  it('rótulo do mês', () => expect(periodLabel('month', '2026-12-10')).toBe('dezembro de 2026'));
  it('rótulo da semana', () => expect(periodLabel('week', '2026-12-31')).toBe('28/12 a 03/01'));
  it('inRange inclusivo', () => expect(inRange('2026-12-07', { start: '2026-12-07', end: '2026-12-13' })).toBe(true));
});
