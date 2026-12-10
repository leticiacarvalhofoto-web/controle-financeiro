import Dexie, { type EntityTable } from 'dexie';
import type { Category, Entry, Recurring } from '../domain/types';

export interface Setting { key: string; value: unknown }

export const db = new Dexie('controle-financeiro') as Dexie & {
  categories: EntityTable<Category, 'id'>;
  entries: EntityTable<Entry, 'id'>;
  recurrings: EntityTable<Recurring, 'id'>;
  settings: EntityTable<Setting, 'key'>;
};

db.version(1).stores({
  categories: 'id, type, order',
  entries: 'id, date, categoryId, type, recurringId',
  recurrings: 'id, nextDue',
  settings: 'key',
});

export function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/** Só para testes. */
export async function resetDb(): Promise<void> {
  await Promise.all([db.categories.clear(), db.entries.clear(), db.recurrings.clear(), db.settings.clear()]);
}

export async function getSetting<T>(key: string): Promise<T | undefined> {
  return (await db.settings.get(key))?.value as T | undefined;
}
export async function setSetting(key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value });
}
