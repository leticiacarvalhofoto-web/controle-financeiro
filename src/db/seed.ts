import { db, getSetting, setSetting } from './db';
import type { Category } from '../domain/types';

type SeedRow = [id: string, name: string, emoji: string, color: string];

// Paleta suave: tons pastel que funcionam sobre fundo creme.
const OUT: SeedRow[] = [
  ['estudio', 'Despesas estúdio', '📷', '#b8a1d9'],
  ['mercado', 'Mercado', '🛒', '#9cc5a1'],
  ['acougue', 'Açougue', '🥩', '#e3a09a'],
  ['alimentacao', 'Alimentação fora', '🍽️', '#f2b880'],
  ['moradia', 'Moradia', '🏠', '#a3c4dc'],
  ['contas', 'Contas da casa', '💡', '#f3d27a'],
  ['transporte', 'Transporte', '🚗', '#8fb9b5'],
  ['saude', 'Saúde e farmácia', '💊', '#e8a0a0'],
  ['educacao', 'Educação', '📚', '#a7b5e0'],
  ['lazer', 'Lazer', '🎉', '#f0a6c4'],
  ['compras', 'Compras e vestuário', '🛍️', '#d4b48c'],
  ['beleza', 'Beleza e cuidados', '💅', '#e7b7d8'],
  ['assinaturas', 'Assinaturas', '📺', '#9fb4c7'],
  ['pets', 'Pets', '🐾', '#c9b79c'],
  ['impostos', 'Impostos e taxas', '🧾', '#b0b0a8'],
  ['outros-out', 'Outros', '✨', '#c4c0b8'],
];
const IN: SeedRow[] = [
  ['trabalho', 'Trabalho e serviços', '💼', '#8cc0a0'],
  ['salario', 'Salário', '💰', '#a6cfa0'],
  ['pix', 'Pix recebido', '⚡', '#9fd0c4'],
  ['reembolso', 'Reembolso', '↩️', '#b5c99a'],
  ['outros-in', 'Outros', '✨', '#c4c0b8'],
];

const CATS_VERSION = 3;

// Ordem de preferência para dar lugar à categoria Natal (só se ainda não tiver lançamentos).
const NATAL_CANDIDATES = ['pets', 'educacao', 'impostos', 'beleza', 'presentes', 'lazer', 'compras', 'assinaturas'];

function build(out: SeedRow[]): Category[] {
  const make = (type: 'in' | 'out', offset: number) => ([id, name, emoji, color]: SeedRow, i: number): Category => ({
    id, name, emoji, color, type, hidden: false, order: offset + i, ...(id === 'estudio' ? { fixed: true } : {}),
  });
  return [...out.map(make('out', 0)), ...IN.map(make('in', 100))];
}

export function defaultCategories(): Category[] {
  return build(OUT);
}

/** Lista da primeira versão (com Presentes, sem Açougue). Usada para testar a migração. */
export function legacyCategoriesV1(): Category[] {
  const v1 = OUT.filter(([id]) => id !== 'acougue');
  v1.splice(v1.findIndex(([id]) => id === 'impostos'), 0, ['presentes', 'Presentes', '🎁', '#e9a98b']);
  return build(v1);
}

async function isUsed(categoryId: string): Promise<boolean> {
  return (await db.entries.where('categoryId').equals(categoryId).count()) > 0
    || (await db.recurrings.filter(r => r.categoryId === categoryId).count()) > 0;
}

/** Cria as categorias padrão na primeira vez e atualiza listas antigas. */
export async function ensureSeed(): Promise<void> {
  await db.transaction('rw', db.categories, db.entries, db.recurrings, db.settings, async () => {
    let version: number;
    if ((await db.categories.count()) === 0) {
      await db.categories.bulkAdd(defaultCategories());
      version = 2;
    } else {
      version = (await getSetting<number>('catsVersion')) ?? 1;
    }
    if (version < 2) {
      // v2: sai Presentes, entra Açougue depois de Mercado.
      for (const def of defaultCategories().filter(c => c.type === 'out')) {
        const cur = await db.categories.get(def.id);
        if (cur) await db.categories.update(def.id, { order: def.order });
        else await db.categories.add(def);
      }
      if (await isUsed('presentes')) await db.categories.update('presentes', { hidden: true, order: 50 });
      else await db.categories.delete('presentes');
    }
    if (version < 3 && !(await db.categories.get('natal'))) {
      // v3: Natal ocupa o lugar da primeira candidata ainda sem uso.
      let order = 2.5;
      for (const id of NATAL_CANDIDATES) {
        const cat = await db.categories.get(id);
        if (cat && !(await isUsed(id))) {
          order = cat.order;
          await db.categories.delete(id);
          break;
        }
      }
      await db.categories.add({ id: 'natal', name: 'Natal', emoji: '🎄', color: '#d98b8b', type: 'out', hidden: false, order });
    }
    await setSetting('catsVersion', CATS_VERSION);
  });
}
