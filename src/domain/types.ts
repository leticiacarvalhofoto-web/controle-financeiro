export type EntryType = 'in' | 'out';
export type Frequency = 'weekly' | 'monthly' | 'yearly';

export interface Category {
  id: string;
  name: string;
  type: EntryType;
  emoji: string;
  color: string;
  hidden: boolean;
  order: number;
  fixed?: boolean;
}

export interface Entry {
  id: string;
  type: EntryType;
  /** centavos, sempre positivo */
  amount: number;
  categoryId: string;
  /** YYYY-MM-DD */
  date: string;
  note?: string;
  recurringId?: string;
  createdAt: number;
}

export interface Recurring {
  id: string;
  type: EntryType;
  amount: number;
  categoryId: string;
  note: string;
  frequency: Frequency;
  /** dia do mês (1–31) para mensal/anual */
  anchorDay: number;
  /** mês (1–12) para anual */
  anchorMonth?: number;
  /** próximo vencimento ainda não pago (YYYY-MM-DD) */
  nextDue: string;
  endDate?: string;
  paused: boolean;
  createdAt: number;
}
