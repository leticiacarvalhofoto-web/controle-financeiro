import { firstDue } from './recurrence';
import type { Frequency, Recurring } from './types';

export interface RecurringForm {
  amount: number; note: string; categoryId: string; frequency: Frequency;
  nextDue: string; endDate: string; paused: boolean;
}

/** Calcula o que salvar ao editar uma recorrente. */
export function recurringChanges(rec: Recurring, f: RecurringForm, today: string): Partial<Recurring> {
  const [, m, d] = f.nextDue.split('-').map(Number);
  const dateEdited = f.nextDue !== rec.nextDue;
  const anchorDay = dateEdited ? d : rec.anchorDay;
  const anchorMonth = f.frequency === 'yearly' ? (dateEdited ? m : rec.anchorMonth ?? m) : undefined;
  let nextDue = f.nextDue;
  // Ao despausar, não traz de volta os vencimentos do período pausado.
  if (rec.paused && !f.paused && nextDue < today) nextDue = firstDue(today, f.frequency, anchorDay, anchorMonth);
  return {
    amount: f.amount, note: f.note.trim(), categoryId: f.categoryId, frequency: f.frequency,
    nextDue, paused: f.paused, anchorDay, anchorMonth, endDate: f.endDate || undefined,
  };
}
