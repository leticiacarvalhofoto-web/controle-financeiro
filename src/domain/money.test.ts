import { describe, it, expect } from 'vitest';
import { parseMoney, formatMoney } from './money';

describe('parseMoney', () => {
  it('aceita vírgula decimal', () => expect(parseMoney('12,50')).toBe(1250));
  it('aceita milhar com ponto e uma casa', () => expect(parseMoney('1.234,5')).toBe(123450));
  it('aceita inteiro', () => expect(parseMoney('40')).toBe(4000));
  it('aceita R$ e espaços', () => expect(parseMoney(' R$ 7,05 ')).toBe(705));
  it('vazio é null', () => expect(parseMoney('')).toBeNull());
  it('zero é null', () => expect(parseMoney('0')).toBeNull());
  it('texto é null', () => expect(parseMoney('abc')).toBeNull());
  it('negativo é null', () => expect(parseMoney('-5')).toBeNull());
});

describe('formatMoney', () => {
  it('formata em reais', () => {
    const s = formatMoney(123456);
    expect(s).toContain('1.234,56');
    expect(s).toContain('R$');
  });
});
