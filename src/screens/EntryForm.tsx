import { useMemo, useState } from 'react';
import { Sheet } from '../components/Sheet';
import { Switch } from '../components/Switch';
import { CategoryGrid } from '../components/CategoryGrid';
import { centsToInput, parseMoney } from '../domain/money';
import { todayISO } from '../domain/dates';
import type { Category, Entry, EntryType, Frequency } from '../domain/types';
import { parseNotificationText, type Prefill } from '../domain/notification';
import { addEntry, addPaidRecurring, addRecurring, deleteEntry, restoreEntry, updateEntry } from '../db/actions';

export const FREQ_LABEL: Record<Frequency, string> = { weekly: 'Toda semana', monthly: 'Todo mês', yearly: 'Todo ano' };

interface Props {
  categories: Category[];
  entry?: Entry;
  startRecurring?: boolean;
  prefill?: Prefill;
  onClose: () => void;
  onDone: (msg: string, undo?: () => void) => void;
}

export function EntryForm({ categories, entry, startRecurring, prefill, onClose, onDone }: Props) {
  const today = todayISO();
  const [amount, setAmount] = useState(entry ? centsToInput(entry.amount) : prefill?.amount ? centsToInput(prefill.amount) : '');
  const [type, setType] = useState<EntryType>(entry?.type ?? prefill?.type ?? 'out');
  const [categoryId, setCategoryId] = useState(entry?.categoryId ?? '');
  const [date, setDate] = useState(entry?.date ?? today);
  const [note, setNote] = useState(entry?.note ?? '');
  const [repeat, setRepeat] = useState(!!startRecurring);
  const [freq, setFreq] = useState<Frequency>('monthly');
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState('');

  const cents = parseMoney(amount);
  const visible = useMemo(() => categories.filter(c => c.type === type && (!c.hidden || c.id === categoryId)), [categories, type, categoryId]);
  const canSave = cents !== null && !!categoryId && !!date && !busy;

  async function pasteFromNotice() {
    try {
      const p = parseNotificationText(await navigator.clipboard.readText());
      if (!p.amount) { setHint('Não achei um valor em R$ no texto copiado'); return; }
      setAmount(centsToInput(p.amount));
      if (p.type) switchType(p.type);
      setHint('');
    } catch {
      setHint('Não consegui ler o texto copiado');
    }
  }

  function switchType(t: EntryType) {
    setType(t);
    if (categories.find(c => c.id === categoryId)?.type !== t) setCategoryId('');
  }

  async function save(catId: string = categoryId) {
    if (cents === null || !catId || !date || busy) return;
    setBusy(true);
    const base = { type, amount: cents, categoryId: catId, note: note.trim() };
    try {
      if (entry) {
        await updateEntry(entry.id, { ...base, date, note: base.note || undefined });
        onDone('Lançamento atualizado');
      } else if (repeat) {
        const [, m, d] = date.split('-').map(Number);
        const rec = { ...base, frequency: freq, anchorDay: d, anchorMonth: freq === 'yearly' ? m : undefined, start: date };
        if (date <= today) {
          await addPaidRecurring(rec);
          onDone('Salvo e marcado como recorrente');
        } else {
          await addRecurring(rec);
          onDone('Recorrente criada: vence em ' + date.split('-').reverse().join('/'));
        }
      } else {
        const created = await addEntry({ ...base, date, note: base.note || undefined });
        onDone(type === 'out' ? 'Saída lançada' : 'Entrada lançada', () => { void deleteEntry(created.id); });
      }
      onClose();
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!entry) return;
    const removed = await deleteEntry(entry.id);
    onClose();
    if (removed) onDone('Lançamento apagado', () => { void restoreEntry(removed); });
  }

  return (
    <Sheet title={entry ? 'Editar lançamento' : repeat ? 'Nova recorrente' : 'Novo lançamento'} onClose={onClose}>
      <div className="type-toggle">
        <button type="button" className={`out${type === 'out' ? ' on' : ''}`} onClick={() => switchType('out')}>Saída</button>
        <button type="button" className={`in${type === 'in' ? ' on' : ''}`} onClick={() => switchType('in')}>Entrada</button>
      </div>
      <div className="amount-wrap">
        <span className="cur">R$</span>
        <input
          className="amount-input" inputMode="decimal" placeholder="0,00" autoFocus={!entry}
          value={amount} onChange={e => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
          aria-label="Valor"
        />
      </div>
      {!entry && typeof navigator !== 'undefined' && !!navigator.clipboard && (
        <button type="button" className="link" style={{ display: 'block', margin: '-4px auto 10px' }} onClick={pasteFromNotice}>📋 Colar do aviso do banco</button>
      )}
      <CategoryGrid
        categories={visible} value={categoryId}
        onChange={id => { setCategoryId(id); setHint(''); }}
        onDoubleTap={id => { if (cents === null) setHint('Digite o valor antes de salvar'); else void save(id); }}
      />
      {hint ? <p className="error" style={{ textAlign: 'center' }}>{hint}</p>
        : !entry && <p className="muted small" style={{ textAlign: 'center', margin: '8px 0 0' }}>Dica: toque duas vezes na categoria para salvar na hora.</p>}
      <div className="fields">
        <div className="field">
          <label htmlFor="note">Descrição</label>
          <input id="note" placeholder="opcional" value={note} onChange={e => setNote(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="date">Data</label>
          <input id="date" type="date" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        {!entry && (
          <div className="field">
            <label>Recorrente</label>
            <Switch on={repeat} onChange={setRepeat} label="Recorrente" />
          </div>
        )}
        {!entry && repeat && (
          <div className="field">
            <label htmlFor="freq">Repete</label>
            <select id="freq" value={freq} onChange={e => setFreq(e.target.value as Frequency)}>
              {Object.entries(FREQ_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
        )}
      </div>
      {!entry && repeat && (
        <p className="muted small" style={{ margin: '-4px 4px 14px' }}>
          {date <= today
            ? 'Este pagamento entra hoje e o próximo vencimento aparece no Painel.'
            : 'Fica como "a pagar" até a data; aí é só tocar em Paguei.'}
        </p>
      )}
      <button className="btn" disabled={!canSave} onClick={() => save()}>Salvar</button>
      {entry && <button className="btn danger" onClick={remove}>Apagar lançamento</button>}
    </Sheet>
  );
}
