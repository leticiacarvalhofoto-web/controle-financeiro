import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PaySheet } from './PaySheet';
import { db, resetDb } from '../db/db';
import { addRecurring } from '../db/actions';

beforeEach(async () => { await resetDb(); });

describe('PaySheet', () => {
  it('dois toques rápidos em Paguei registram um pagamento só', async () => {
    const rec = await addRecurring({ type: 'out', amount: 9990, categoryId: 'contas', note: 'Internet', frequency: 'monthly', anchorDay: 5, start: '2026-11-01' });
    let done = 0;
    render(<PaySheet rec={rec} onClose={() => {}} onDone={() => { done++; }} />);
    const btn = screen.getByText('Paguei');
    fireEvent.click(btn);
    fireEvent.click(btn);
    await waitFor(() => expect(done).toBe(1));
    await new Promise(r => setTimeout(r, 50));
    expect(await db.entries.count()).toBe(1);
  });
});
