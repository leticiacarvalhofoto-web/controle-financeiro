import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import App from './App';
import { resetDb } from './db/db';

beforeEach(async () => { await resetDb(); });

describe('App', () => {
  it('lançar 12,50 em Mercado aparece no painel do mês', async () => {
    render(<App />);
    expect(await screen.findByText('Para onde foi o dinheiro')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Novo lançamento'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Valor'), { target: { value: '12,50' } });
    fireEvent.click(await within(dialog).findByText('Mercado'));
    fireEvent.click(within(dialog).getByText('Salvar'));
    expect(await screen.findByText('Saída lançada')).toBeInTheDocument();
    const bars = await screen.findByText(/🛒 Mercado/);
    expect(bars.closest('button')).toHaveTextContent('R$ 12,50');
    expect(bars.closest('button')).toHaveTextContent('100%');
  });

  it('Salvar fica desabilitado sem valor ou sem categoria', async () => {
    render(<App />);
    fireEvent.click(await screen.findByLabelText('Novo lançamento'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Salvar')).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText('Valor'), { target: { value: '30' } });
    expect(within(dialog).getByText('Salvar')).toBeDisabled();
  });
});

describe('toque duplo na categoria', () => {
  it('com valor digitado, salva direto', async () => {
    render(<App />);
    fireEvent.click(await screen.findByLabelText('Novo lançamento'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Valor'), { target: { value: '89,90' } });
    const tile = await within(dialog).findByText('Açougue');
    fireEvent.click(tile);
    fireEvent.click(tile);
    expect(await screen.findByText('Saída lançada')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  it('sem valor, não salva e avisa', async () => {
    render(<App />);
    fireEvent.click(await screen.findByLabelText('Novo lançamento'));
    const dialog = await screen.findByRole('dialog');
    const tile = await within(dialog).findByText('Mercado');
    fireEvent.click(tile);
    fireEvent.click(tile);
    expect(await within(dialog).findByText('Digite o valor antes de salvar')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('lançar a partir do aviso do banco', () => {
  it('link do Atalhos abre o formulário já preenchido', async () => {
    window.location.hash = '#lancar?texto=' + encodeURIComponent('Pix enviado: R$ 45,90 para Maria');
    render(<App />);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText('Valor')).toHaveValue('45,90');
    expect(within(dialog).getByLabelText('Descrição')).toHaveValue('');
    expect(window.location.hash).toBe('');
  });
  it('botão Colar do aviso preenche com o texto copiado', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: () => Promise.resolve('Compra aprovada de R$ 89,90 em ACOUGUE BOI') } });
    render(<App />);
    fireEvent.click(await screen.findByLabelText('Novo lançamento'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByText(/Colar do aviso/));
    await waitFor(() => expect(within(dialog).getByLabelText('Valor')).toHaveValue('89,90'));
    expect(within(dialog).getByLabelText('Descrição')).toHaveValue('');
  });
  it('Colar fica sempre em Saída, mesmo com texto de Pix recebido', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: () => Promise.resolve('Pix recebido de R$ 483,84') } });
    render(<App />);
    fireEvent.click(await screen.findByLabelText('Novo lançamento'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByText(/Colar do aviso/));
    await waitFor(() => expect(within(dialog).getByLabelText('Valor')).toHaveValue('483,84'));
    expect(within(dialog).getByText('Saída')).toHaveClass('on');
  });
  it('link de aviso de Pix recebido abre em Saída', async () => {
    window.location.hash = '#lancar?texto=' + encodeURIComponent('Pix recebido de R$ 2,50');
    render(<App />);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText('Valor')).toHaveValue('2,50');
    expect(within(dialog).getByText('Saída')).toHaveClass('on');
  });
});
