import { formatDate } from './dates';
import type { Category, Entry, Recurring } from './types';

export interface BackupData { categories: Category[]; entries: Entry[]; recurrings: Recurring[] }

const APP = 'controle-financeiro';
const INVALID = 'Arquivo de backup inválido';

export function exportBackup(data: BackupData): string {
  return JSON.stringify({ app: APP, version: 1, exportedAt: new Date().toISOString(), ...data });
}

const isStr = (v: unknown) => typeof v === 'string' && v.length > 0;
const isType = (v: unknown) => v === 'in' || v === 'out';
const isAmount = (v: unknown) => Number.isInteger(v) && (v as number) > 0;
const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Lê e valida um backup. Lança Error('Arquivo de backup inválido') se algo não bater. */
export function parseBackup(text: string): BackupData {
  let raw: any;
  try { raw = JSON.parse(text); } catch { throw new Error(INVALID); }
  if (!raw || raw.app !== APP || !Array.isArray(raw.categories) || !Array.isArray(raw.entries) || !Array.isArray(raw.recurrings))
    throw new Error(INVALID);
  const okCat = raw.categories.every((c: any) => isStr(c.id) && isStr(c.name) && isType(c.type));
  const okEntry = raw.entries.every((e: any) => isStr(e.id) && isType(e.type) && isAmount(e.amount) && isStr(e.categoryId) && isDate(e.date));
  const okRec = raw.recurrings.every((r: any) => isStr(r.id) && isType(r.type) && isAmount(r.amount) && isDate(r.nextDue)
    && ['weekly', 'monthly', 'yearly'].includes(r.frequency));
  if (!okCat || !okEntry || !okRec) throw new Error(INVALID);
  return { categories: raw.categories, entries: raw.entries, recurrings: raw.recurrings };
}

const csvCell = (s: string) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

/** CSV para Excel/Numbers em português: separador ";" e vírgula decimal. Saídas negativas. */
export function toCSV(entries: Entry[], categories: Category[]): string {
  const names = new Map(categories.map(c => [c.id, c.name]));
  const rows = [...entries].sort((a, b) => (a.date < b.date ? -1 : 1)).map(e => [
    formatDate(e.date),
    e.type === 'in' ? 'Entrada' : 'Saída',
    csvCell(names.get(e.categoryId) ?? ''),
    csvCell(e.note ?? ''),
    ((e.type === 'in' ? 1 : -1) * e.amount / 100).toFixed(2).replace('.', ','),
  ].join(';'));
  return ['Data;Tipo;Categoria;Descrição;Valor', ...rows].join('\n') + '\n';
}
