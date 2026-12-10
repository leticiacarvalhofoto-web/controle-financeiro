import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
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
