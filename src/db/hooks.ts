import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import type { Category, Entry, Recurring } from '../domain/types';

export function useCategories(): Category[] {
  return useLiveQuery(() => db.categories.orderBy('order').toArray(), [], []);
}
export function useEntries(): Entry[] {
  return useLiveQuery(() => db.entries.toArray(), [], []);
}
export function useRecurrings(): Recurring[] {
  return useLiveQuery(() => db.recurrings.orderBy('nextDue').toArray(), [], []);
}
export function useSetting<T>(key: string): T | undefined {
  return useLiveQuery(async () => (await db.settings.get(key))?.value as T | undefined, [key]);
}
