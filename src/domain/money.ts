const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Converte o texto digitado (pt-BR) em centavos. Retorna null se vazio, inválido ou ≤ 0. */
export function parseMoney(input: string): number | null {
  const clean = input.replace(/R\$/g, '').replace(/\s/g, '');
  if (!/^\d{1,3}(\.\d{3})*(,\d{0,2})?$|^\d+(,\d{0,2})?$|^\d+\.\d{1,2}$/.test(clean)) return null;
  let normalized: string;
  if (clean.includes(',')) normalized = clean.replace(/\./g, '').replace(',', '.');
  else if (/^\d+\.\d{1,2}$/.test(clean)) normalized = clean; // "12.5" digitado com ponto
  else normalized = clean.replace(/\./g, '');
  const cents = Math.round(parseFloat(normalized) * 100);
  return Number.isFinite(cents) && cents > 0 ? cents : null;
}

export function formatMoney(cents: number): string {
  return BRL.format(cents / 100);
}

/** Centavos -> texto para um campo editável, ex.: 1250 -> "12,50". */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',');
}
