import { describe, it, expect } from 'vitest';
import { parseNotificationText, parseLaunchHash } from './notification';

describe('parseNotificationText', () => {
  it('Pix enviado', () =>
    expect(parseNotificationText('Pix enviado: R$ 45,90 para Maria Souza')).toEqual({ amount: 4590, note: 'Maria Souza' }));
  it('compra no cartão com milhar', () =>
    expect(parseNotificationText('Compra aprovada de R$ 1.234,56 em PADARIA PAO QUENTE.')).toEqual({ amount: 123456, note: 'PADARIA PAO QUENTE' }));
  it('sem espaço depois do R$', () =>
    expect(parseNotificationText('Você pagou R$25,00 no MERCADO BOM')).toEqual({ amount: 2500, note: 'MERCADO BOM' }));
  it('sem destinatário, só valor', () =>
    expect(parseNotificationText('Transferência de R$ 300,00 realizada')).toEqual({ amount: 30000 }));
  it('texto sem valor', () => expect(parseNotificationText('Seu cartão chegou!')).toEqual({}));
});

describe('parseLaunchHash', () => {
  it('lê valor e descrição do link', () =>
    expect(parseLaunchHash('#lancar?valor=45%2C90&desc=Padaria')).toEqual({ amount: 4590, note: 'Padaria' }));
  it('aceita o texto inteiro da notificação', () =>
    expect(parseLaunchHash('#lancar?texto=' + encodeURIComponent('Pix enviado: R$ 12,00 para João'))).toEqual({ amount: 1200, note: 'João' }));
  it('outro hash não abre nada', () => expect(parseLaunchHash('#outra')).toBeNull());
});
