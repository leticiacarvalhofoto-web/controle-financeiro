import { addDays, daysInMonth } from './dates';
import type { Frequency, Recurring } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

function clampDate(year: number, month1: number, day: number): string {
  return `${year}-${pad(month1)}-${pad(Math.min(day, daysInMonth(year, month1)))}`;
}

/** Próximo vencimento depois de `due`. Dias 29–31 caem no último dia em meses curtos. */
export function advanceDue(due: string, freq: Frequency, anchorDay: number, anchorMonth?: number): string {
  if (freq === 'weekly') return addDays(due, 7);
  const [y, m] = due.split('-').map(Number);
  if (freq === 'yearly') return clampDate(y + 1, anchorMonth ?? m, anchorDay);
  const total = y * 12 + m; // mês seguinte (m é 1-based)
  return clampDate(Math.floor(total / 12), (total % 12) + 1, anchorDay);
}

/** Primeiro vencimento na data `start` ou depois dela. */
export function firstDue(start: string, freq: Frequency, anchorDay: number, anchorMonth?: number): string {
  if (freq === 'weekly') return start;
  const [y, m] = start.split('-').map(Number);
  const candidate = freq === 'yearly' ? clampDate(y, anchorMonth ?? m, anchorDay) : clampDate(y, m, anchorDay);
  return candidate >= start ? candidate : advanceDue(candidate, freq, anchorDay, anchorMonth);
}

export type DueStatus = 'overdue' | 'today' | 'upcoming';
export interface PendingDue { due: string; status: DueStatus }

/** Vencimentos não pagos, do mais antigo até hoje + horizonte. */
export function pendingDues(rec: Recurring, today: string, horizonDays: number): PendingDue[] {
  if (rec.paused) return [];
  const limit = addDays(today, horizonDays);
  const out: PendingDue[] = [];
  let due = rec.nextDue;
  while (due <= limit && (!rec.endDate || due <= rec.endDate) && out.length < 120) {
    out.push({ due, status: due < today ? 'overdue' : due === today ? 'today' : 'upcoming' });
    due = advanceDue(due, rec.frequency, rec.anchorDay, rec.anchorMonth);
  }
  return out;
}
