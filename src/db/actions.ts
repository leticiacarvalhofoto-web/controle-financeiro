import { db, newId } from './db';
import type { BackupData } from '../domain/backup';
import { advanceDue, firstDue } from '../domain/recurrence';
import type { Category, Entry, EntryType, Frequency, Recurring } from '../domain/types';

export interface NewEntry { type: EntryType; amount: number; categoryId: string; date: string; note?: string; recurringId?: string }

export async function addEntry(input: NewEntry): Promise<Entry> {
  const entry: Entry = { ...input, id: newId(), createdAt: Date.now() };
  await db.entries.add(entry);
  return entry;
}

export async function updateEntry(id: string, changes: Partial<Omit<Entry, 'id'>>): Promise<void> {
  await db.entries.update(id, changes);
}

/** Apaga e devolve o registro, para permitir "Desfazer". */
export async function deleteEntry(id: string): Promise<Entry | undefined> {
  const entry = await db.entries.get(id);
  if (entry) await db.entries.delete(id);
  return entry;
}

export async function restoreEntry(entry: Entry): Promise<void> {
  await db.entries.put(entry);
}

export interface NewRecurring {
  type: EntryType; amount: number; categoryId: string; note: string;
  frequency: Frequency; anchorDay: number; anchorMonth?: number;
  /** data a partir da qual vale (normalmente a data do formulário) */
  start: string;
  endDate?: string;
}

export async function addRecurring(input: NewRecurring): Promise<Recurring> {
  const { start, ...rest } = input;
  const rec: Recurring = {
    ...rest, id: newId(), paused: false, createdAt: Date.now(),
    nextDue: firstDue(start, input.frequency, input.anchorDay, input.anchorMonth),
  };
  await db.recurrings.add(rec);
  return rec;
}

export async function updateRecurring(id: string, changes: Partial<Omit<Recurring, 'id'>>): Promise<void> {
  await db.recurrings.update(id, changes);
}

export async function deleteRecurring(id: string): Promise<void> {
  await db.recurrings.delete(id);
}

/** Registra o pagamento do vencimento mais antigo (lançado no dia em que foi pago) e avança para o próximo. */
export async function markPaid(recId: string, amount: number, paidOn: string): Promise<Entry> {
  return db.transaction('rw', db.recurrings, db.entries, async () => {
    const rec = await db.recurrings.get(recId);
    if (!rec) throw new Error('Recorrente não encontrada');
    const entry: Entry = {
      id: newId(), type: rec.type, amount, categoryId: rec.categoryId, date: paidOn,
      note: rec.note || undefined, recurringId: rec.id, createdAt: Date.now(),
    };
    await db.entries.add(entry);
    await db.recurrings.update(rec.id, { nextDue: advanceDue(rec.nextDue, rec.frequency, rec.anchorDay, rec.anchorMonth) });
    return entry;
  });
}

/** Pula um vencimento sem registrar pagamento. */
export async function skipDue(recId: string): Promise<void> {
  const rec = await db.recurrings.get(recId);
  if (rec) await db.recurrings.update(rec.id, { nextDue: advanceDue(rec.nextDue, rec.frequency, rec.anchorDay, rec.anchorMonth) });
}

export async function saveCategory(cat: Category): Promise<void> {
  await db.categories.put(cat);
}

export async function createCategory(name: string, type: EntryType, emoji: string, color: string): Promise<Category> {
  const max = await db.categories.where('type').equals(type).toArray();
  const cat: Category = { id: newId(), name, type, emoji, color, hidden: false, order: Math.max(0, ...max.map(c => c.order)) + 1 };
  await db.categories.add(cat);
  return cat;
}

/** Recorrente cujo primeiro pagamento já aconteceu na data do formulário. */
export async function addPaidRecurring(input: NewRecurring): Promise<{ rec: Recurring; entry: Entry }> {
  return db.transaction('rw', db.recurrings, db.entries, async () => {
    const { start, ...rest } = input;
    const rec: Recurring = {
      ...rest, id: newId(), paused: false, createdAt: Date.now(),
      nextDue: advanceDue(start, input.frequency, input.anchorDay, input.anchorMonth),
    };
    await db.recurrings.add(rec);
    const entry = await addEntry({
      type: input.type, amount: input.amount, categoryId: input.categoryId, date: start,
      note: input.note || undefined, recurringId: rec.id,
    });
    return { rec, entry };
  });
}

export async function exportAll(): Promise<BackupData> {
  const [categories, entries, recurrings] = await Promise.all([db.categories.toArray(), db.entries.toArray(), db.recurrings.toArray()]);
  return { categories, entries, recurrings };
}

/** Substitui todos os dados pelos do backup (já validado por parseBackup). */
export async function importAll(data: BackupData): Promise<void> {
  await db.transaction('rw', db.categories, db.entries, db.recurrings, async () => {
    await Promise.all([db.categories.clear(), db.entries.clear(), db.recurrings.clear()]);
    await db.categories.bulkAdd(data.categories);
    await db.entries.bulkAdd(data.entries);
    await db.recurrings.bulkAdd(data.recurrings);
  });
}
