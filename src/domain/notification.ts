import { parseMoney } from './money';

export interface Prefill { amount?: number; note?: string }

const AMOUNT = /R\$\s?(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})/i;
// Destinatário ou loja: o que vem depois de "para", "em", "no" ou "na", depois do valor.
const TARGET = /\b(?:para|em|no|na)\s+(.+?)\s*(?:[.!]\s*$|\s+(?:às|as|com|via|foi|aprovad[ao])\b|$)/i;

/** Tira valor e descrição do texto de uma notificação de banco. */
export function parseNotificationText(text: string): Prefill {
  const m = AMOUNT.exec(text);
  if (!m) return {};
  const amount = parseMoney(m[1]) ?? undefined;
  const after = text.slice(m.index + m[0].length);
  const t = TARGET.exec(after);
  const note = t?.[1]?.trim().replace(/[.,;:]+$/, '');
  return note ? { amount, note } : { amount };
}

/** Lê "#lancar?valor=..&desc=.." ou "#lancar?texto=<notificação>" (usado pelo app Atalhos). */
export function parseLaunchHash(hash: string): Prefill | null {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  if (path !== 'lancar') return null;
  const p = new URLSearchParams(query);
  const texto = p.get('texto');
  if (texto) return parseNotificationText(texto);
  const out: Prefill = {};
  const v = p.get('valor');
  if (v) { const c = parseMoney(v); if (c !== null) out.amount = c; }
  const d = p.get('desc')?.trim();
  if (d) out.note = d;
  return out;
}
