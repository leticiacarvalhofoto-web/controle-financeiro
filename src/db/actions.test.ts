import { describe, it, expect, beforeEach } from 'vitest';
import { db, resetDb } from './db';
import { ensureSeed } from './seed';
import { addEntry, deleteEntry, restoreEntry, addRecurring, addPaidRecurring, markPaid, updateEntry, exportAll, importAll } from './actions';

beforeEach(async () => { await resetDb(); });

describe('seed', () => {
  it('cria categorias uma vez só, com Despesas estúdio fixa no topo', async () => {
    await ensureSeed();
    await ensureSeed();
    const cats = await db.categories.orderBy('order').toArray();
    const outs = cats.filter(c => c.type === 'out');
    expect(outs[0].name).toBe('Despesas estúdio');
    expect(outs[0].fixed).toBe(true);
    expect(outs).toHaveLength(16);
    expect(cats.filter(c => c.type === 'in')).toHaveLength(5);
  });
});

describe('lançamentos', () => {
  it('adiciona, edita, apaga e desfaz', async () => {
    const e = await addEntry({ type: 'out', amount: 1250, categoryId: 'mercado', date: '2026-12-10' });
    await updateEntry(e.id, { amount: 1300 });
    expect((await db.entries.get(e.id))?.amount).toBe(1300);
    const removed = await deleteEntry(e.id);
    expect(await db.entries.count()).toBe(0);
    await restoreEntry(removed!);
    expect(await db.entries.count()).toBe(1);
  });
});

describe('recorrentes', () => {
  it('não vira lançamento antes de pagar; Paguei cria saída e avança o mês', async () => {
    const r = await addRecurring({
      type: 'out', amount: 150000, categoryId: 'moradia', note: 'Aluguel',
      frequency: 'monthly', anchorDay: 15, start: '2026-12-10',
    });
    expect(r.nextDue).toBe('2026-12-15');
    expect(await db.entries.count()).toBe(0);
    const entry = await markPaid(r.id, 155000, '2026-12-11');
    expect(entry).toMatchObject({ type: 'out', amount: 155000, date: '2026-12-11', recurringId: r.id, note: 'Aluguel' });
    expect((await db.recurrings.get(r.id))?.nextDue).toBe('2027-01-15');
    expect((await db.recurrings.get(r.id))?.amount).toBe(150000);
  });
});

describe('recorrente lançada já paga', () => {
  it('cria o lançamento de hoje e o próximo vencimento no mês seguinte', async () => {
    const { rec, entry } = await addPaidRecurring({
      type: 'out', amount: 4990, categoryId: 'assinaturas', note: 'Streaming',
      frequency: 'monthly', anchorDay: 10, start: '2026-12-10',
    });
    expect(entry.date).toBe('2026-12-10');
    expect(entry.recurringId).toBe(rec.id);
    expect(rec.nextDue).toBe('2027-01-10');
  });
  it('semanal avança 7 dias', async () => {
    const { rec } = await addPaidRecurring({
      type: 'out', amount: 2000, categoryId: 'lazer', note: '', frequency: 'weekly', anchorDay: 10, start: '2026-12-10',
    });
    expect(rec.nextDue).toBe('2026-12-17');
  });
});

describe('backup completo', () => {
  it('importar substitui tudo pelo conteúdo do arquivo', async () => {
    await ensureSeed();
    await addEntry({ type: 'out', amount: 100, categoryId: 'mercado', date: '2026-12-01' });
    const data = await exportAll();
    await addEntry({ type: 'out', amount: 200, categoryId: 'lazer', date: '2026-12-02' });
    await importAll(data);
    expect(await db.entries.count()).toBe(1);
    expect(await db.categories.count()).toBe(21);
  });
});

describe('categorias v2: sem Presentes, Açougue depois de Mercado', () => {
  it('instalação nova já vem com a lista nova', async () => {
    await ensureSeed();
    const outs = (await db.categories.orderBy('order').toArray()).filter(c => c.type === 'out');
    expect(outs.slice(0, 3).map(c => c.name)).toEqual(['Despesas estúdio', 'Mercado', 'Açougue']);
    expect(outs.find(c => c.name === 'Presentes')).toBeUndefined();
    expect(outs).toHaveLength(16);
  });
  it('quem já tinha a lista antiga recebe a mudança; Presentes usada fica escondida, sem perder lançamentos', async () => {
    const old = (await import('./seed')).legacyCategoriesV1();
    await db.categories.bulkAdd(old);
    await addEntry({ type: 'out', amount: 5000, categoryId: 'presentes', date: '2026-12-01' });
    await ensureSeed();
    await ensureSeed();
    const outs = (await db.categories.orderBy('order').toArray()).filter(c => c.type === 'out');
    expect(outs.slice(0, 3).map(c => c.name)).toEqual(['Despesas estúdio', 'Mercado', 'Açougue']);
    expect((await db.categories.get('presentes'))?.hidden).toBe(true);
    expect(await db.entries.count()).toBe(1);
  });
  it('Presentes sem uso é apagada', async () => {
    await db.categories.bulkAdd((await import('./seed')).legacyCategoriesV1());
    await ensureSeed();
    expect(await db.categories.get('presentes')).toBeUndefined();
  });
});

describe('categorias v3: Natal no lugar de uma categoria sem uso', () => {
  it('troca a primeira candidata sem lançamentos (Pets) por Natal, no mesmo lugar', async () => {
    await ensureSeed();
    const outs = (await db.categories.orderBy('order').toArray()).filter(c => c.type === 'out');
    const natal = outs.find(c => c.name === 'Natal');
    expect(natal?.emoji).toBe('🎄');
    expect(outs.find(c => c.id === 'pets')).toBeUndefined();
    expect(outs).toHaveLength(16);
  });
  it('se Pets já foi usada, troca a próxima candidata sem uso', async () => {
    await db.categories.bulkAdd((await import('./seed')).defaultCategories());
    await (await import('./db')).setSetting('catsVersion', 2);
    await addEntry({ type: 'out', amount: 3000, categoryId: 'pets', date: '2026-12-20' });
    await ensureSeed();
    await ensureSeed();
    expect(await db.categories.get('pets')).toBeDefined();
    expect(await db.categories.get('educacao')).toBeUndefined();
    const natal = (await db.categories.toArray()).filter(c => c.name === 'Natal');
    expect(natal).toHaveLength(1);
  });
});
