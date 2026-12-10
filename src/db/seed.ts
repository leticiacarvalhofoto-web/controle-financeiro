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

const CATS_VERSION = 2;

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

/** Cria as categorias padrão na primeira vez e atualiza listas antigas. */
export async function ensureSeed(): Promise<void> {
  await db.transaction('rw', db.categories, db.entries, db.recurrings, db.settings, async () => {
    if ((await db.categories.count()) === 0) {
      await db.categories.bulkAdd(defaultCategories());
    } else if (((await getSetting<number>('catsVersion')) ?? 1) < 2) {
      // v2: sai Presentes, entra Açougue depois de Mercado.
      const defaults = defaultCategories();
      for (const def of defaults.filter(c => c.type === 'out')) {
        const cur = await db.categories.get(def.id);
        if (cur) await db.categories.update(def.id, { order: def.order });
        else await db.categories.add(def);
      }
      const used = (await db.entries.where('categoryId').equals('presentes').count()) > 0
        || (await db.recurrings.filter(r => r.categoryId === 'presentes').count()) > 0;
      if (used) await db.categories.update('presentes', { hidden: true, order: 50 });
      else await db.categories.delete('presentes');
    }
    await setSetting('catsVersion', CATS_VERSION);
  });
}
