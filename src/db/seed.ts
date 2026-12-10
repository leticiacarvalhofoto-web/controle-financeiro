import { db } from './db';
import type { Category } from '../domain/types';

type SeedRow = [id: string, name: string, emoji: string, color: string];

// Paleta suave: tons pastel que funcionam sobre fundo creme.
const OUT: SeedRow[] = [
  ['estudio', 'Despesas estúdio', '📷', '#b8a1d9'],
  ['mercado', 'Mercado', '🛒', '#9cc5a1'],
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
  ['presentes', 'Presentes', '🎁', '#e9a98b'],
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

export function defaultCategories(): Category[] {
  const make = (type: 'in' | 'out', offset: number) => ([id, name, emoji, color]: SeedRow, i: number): Category => ({
    id, name, emoji, color, type, hidden: false, order: offset + i, ...(id === 'estudio' ? { fixed: true } : {}),
  });
  return [...OUT.map(make('out', 0)), ...IN.map(make('in', 100))];
}

/** Cria as categorias padrão na primeira vez. */
export async function ensureSeed(): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    if ((await db.categories.count()) === 0) await db.categories.bulkAdd(defaultCategories());
  });
}
