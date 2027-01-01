import { describe, it, expect } from 'vitest';
import { parseNotificationText, parseLaunchHash, launchUrlToHash } from './notification';

describe('parseNotificationText', () => {
  it('Pix enviado', () =>
    expect(parseNotificationText('Pix enviado: R$ 45,90 para Maria Souza')).toEqual({ type: 'out', amount: 4590, note: 'Maria Souza' }));
  it('compra no cartão com milhar', () =>
    expect(parseNotificationText('Compra aprovada de R$ 1.234,56 em PADARIA PAO QUENTE.')).toEqual({ type: 'out', amount: 123456, note: 'PADARIA PAO QUENTE' }));
  it('sem espaço depois do R$', () =>
    expect(parseNotificationText('Você pagou R$25,00 no MERCADO BOM')).toEqual({ type: 'out', amount: 2500, note: 'MERCADO BOM' }));
  it('sem destinatário, só valor', () =>
    expect(parseNotificationText('Transferência de R$ 300,00 realizada')).toEqual({ type: 'out', amount: 30000 }));
  it('texto sem valor', () => expect(parseNotificationText('Seu cartão chegou!')).toEqual({}));
});

describe('parseLaunchHash', () => {
  it('lê valor e descrição do link', () =>
    expect(parseLaunchHash('#lancar?valor=45%2C90&desc=Padaria')).toEqual({ amount: 4590, note: 'Padaria' }));
  it('aceita o texto inteiro da notificação', () =>
    expect(parseLaunchHash('#lancar?texto=' + encodeURIComponent('Pix enviado: R$ 12,00 para João'))).toEqual({ type: 'out', amount: 1200, note: 'João' }));
  it('outro hash não abre nada', () => expect(parseLaunchHash('#outra')).toBeNull());
});

// Formatos reais de bancos (nomes e documentos fictícios).
describe('formatos Sicredi e InfinitePay', () => {
  it('Sicredi Pix pago: nome antes do CNPJ', () =>
    expect(parseNotificationText('Sicredi Pix Você pagou um Pix no valor de R$ 72,19 Supermercado Exemplo Ltda. CNPJ 00.000.000/0001-00 Banco Tal S.a.'))
      .toEqual({ type: 'out', amount: 7219, note: 'Supermercado Exemplo Ltda' }));
  it('Sicredi Pix pago: nome antes do CPF', () =>
    expect(parseNotificationText('Você pagou um Pix no valor de R$ 23,00 Ana Maria Dos Santos CPF ###.000.000-## Pagseguro'))
      .toEqual({ type: 'out', amount: 2300, note: 'Ana Maria Dos Santos' }));
  it('Sicredi Pix agendado', () =>
    expect(parseNotificationText('O pagamento do Pix Agendado de R$ 30,00 para Igreja Exemplo - Servico De Missoes'))
      .toEqual({ type: 'out', amount: 3000, note: 'Igreja Exemplo - Servico De Missoes' }));
  it('InfinitePay compra com documento antes do nome', () =>
    expect(parseNotificationText('Compra aprovada com sucesso! Você fez uma compra de R$80,80 no 00.000.000 FULANA L.'))
      .toEqual({ type: 'out', amount: 8080, note: 'FULANA L' }));
  it('InfinitePay compra em loja', () =>
    expect(parseNotificationText('Você fez uma compra de R$6,00 no CINEMA EXEMPLO..'))
      .toEqual({ type: 'out', amount: 600, note: 'CINEMA EXEMPLO' }));
  it('InfinitePay Pix enviado', () =>
    expect(parseNotificationText('Pix enviado com sucesso! ✅ Você fez um Pix no valor de R$ 26,00 para JOSE DA SILVA.'))
      .toEqual({ type: 'out', amount: 2600, note: 'JOSE DA SILVA' }));
  it('Pix recebido vira entrada', () =>
    expect(parseNotificationText('Pix recebido de R$ 500,00! 💰 Você recebeu um Pix de EMPRESA EXEMPLO LTDA na sua conta InfinitePay!'))
      .toEqual({ type: 'in', amount: 50000, note: 'EMPRESA EXEMPLO LTDA' }));
  it('propaganda sem centavos não vira lançamento', () =>
    expect(parseNotificationText('Faltam R$ 11.903 em vendas no cartão pra renovar seu plano.')).toEqual({}));
});

describe('launchUrlToHash (app instalado)', () => {
  it('converte financas://lancar?texto= em hash de lançamento', () => {
    const url = 'financas://lancar?texto=' + encodeURIComponent('Pix recebido de R$ 1,00! Você recebeu um Pix');
    const hash = launchUrlToHash(url);
    expect(hash).toBe('#lancar?texto=' + encodeURIComponent('Pix recebido de R$ 1,00! Você recebeu um Pix'));
    expect(parseLaunchHash(hash!)?.amount).toBe(100);
  });
  it('aceita financas:lancar e financas:///lancar', () => {
    expect(launchUrlToHash('financas:lancar?valor=5')).toBe('#lancar?valor=5');
    expect(launchUrlToHash('financas:///lancar?valor=5')).toBe('#lancar?valor=5');
  });
  it('ignora outros esquemas e caminhos', () => {
    expect(launchUrlToHash('https://exemplo.com/lancar?valor=5')).toBeNull();
    expect(launchUrlToHash('financas://outra')).toBeNull();
  });
});
