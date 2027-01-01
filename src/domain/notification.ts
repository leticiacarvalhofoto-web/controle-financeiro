import { parseMoney } from './money';
import type { EntryType } from './types';

export interface Prefill { type?: EntryType; amount?: number; note?: string }

const AMOUNT = /R\$\s?(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})/i;

function clean(raw: string): string | undefined {
  const n = raw
    .split(/\s+(?:CNPJ|CPF)\b/i)[0]
    .split(/\s+(?:às|foi|aprovad[ao])\b/i)[0]
    .replace(/^[\d./-]+\s+/, '') // documento antes do nome (ex.: "49.311.356 FULANA")
    .replace(/[\s.,;:!]+$/, '')
    .trim();
  return n || undefined;
}

/** Tira tipo, valor e descrição do texto de uma notificação de banco (Sicredi, InfinitePay e parecidos). */
export function parseNotificationText(text: string): Prefill {
  const m = AMOUNT.exec(text);
  if (!m) return {};
  const amount = parseMoney(m[1]) ?? undefined;
  const received = /\b(recebeu|recebido)\b/i.test(text);
  let note: string | undefined;
  if (received) {
    const r = /recebeu um pix de\s+(.+?)(?=\s+na sua conta|[!.](?:\s|$)|$)/i.exec(text);
    note = r ? clean(r[1]) : undefined;
  } else {
    const after = text.slice(m.index + m[0].length);
    const t = /^\s*(?:para|em|no|na)\s+(.+)/i.exec(after);
    if (t) note = clean(t[1]);
    else if (/\b(?:CNPJ|CPF)\b/i.test(after)) note = clean(after); // Sicredi: "R$ 72,19 Nome Ltda. CNPJ ..."
  }
  const out: Prefill = { type: received ? 'in' : 'out', amount };
  if (note) out.note = note;
  return out;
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

/** Converte o link do app instalado (financas://lancar?...) no hash que o app já entende. */
export function launchUrlToHash(url: string): string | null {
  const m = /^financas:\/*([^?#]*)(\?[^#]*)?/i.exec(url.trim());
  if (!m || m[1].replace(/\/+$/, '') !== 'lancar') return null;
  return '#lancar' + (m[2] ?? '');
}
