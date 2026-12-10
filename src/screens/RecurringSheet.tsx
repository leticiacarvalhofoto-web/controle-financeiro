import { useState } from 'react';
import { Sheet } from '../components/Sheet';
import { Switch } from '../components/Switch';
import { centsToInput, parseMoney } from '../domain/money';
import type { Category, Frequency, Recurring } from '../domain/types';
import { deleteRecurring, updateRecurring } from '../db/actions';
import { FREQ_LABEL } from './EntryForm';

export function RecurringSheet({ rec, categories, onClose, onDone }: {
  rec: Recurring; categories: Category[]; onClose: () => void; onDone: (msg: string) => void;
}) {
  const [amount, setAmount] = useState(centsToInput(rec.amount));
  const [note, setNote] = useState(rec.note);
  const [categoryId, setCategoryId] = useState(rec.categoryId);
  const [frequency, setFrequency] = useState<Frequency>(rec.frequency);
  const [nextDue, setNextDue] = useState(rec.nextDue);
  const [endDate, setEndDate] = useState(rec.endDate ?? '');
  const [paused, setPaused] = useState(rec.paused);
  const cents = parseMoney(amount);
  const cats = categories.filter(c => c.type === rec.type && (!c.hidden || c.id === categoryId));

  async function save() {
    if (cents === null || !nextDue) return;
    const [, m, d] = nextDue.split('-').map(Number);
    await updateRecurring(rec.id, {
      amount: cents, note: note.trim(), categoryId, frequency, nextDue, paused,
      anchorDay: d, anchorMonth: frequency === 'yearly' ? m : undefined, endDate: endDate || undefined,
    });
    onClose();
    onDone('Recorrente atualizada');
  }

  return (
    <Sheet title="Editar recorrente" onClose={onClose}>
      <div className="amount-wrap">
        <span className="cur">R$</span>
        <input className="amount-input" inputMode="decimal" value={amount} aria-label="Valor"
          onChange={e => setAmount(e.target.value.replace(/[^\d.,]/g, ''))} />
      </div>
      <div className="fields">
        <div className="field"><label htmlFor="rn">Descrição</label><input id="rn" value={note} onChange={e => setNote(e.target.value)} placeholder="ex.: Aluguel" /></div>
        <div className="field"><label htmlFor="rc">Categoria</label>
          <select id="rc" value={categoryId} onChange={e => setCategoryId(e.target.value)}>
            {cats.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="rf">Repete</label>
          <select id="rf" value={frequency} onChange={e => setFrequency(e.target.value as Frequency)}>
            {Object.entries(FREQ_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="rd">Próximo vencimento</label><input id="rd" type="date" value={nextDue} onChange={e => setNextDue(e.target.value)} /></div>
        <div className="field"><label htmlFor="re">Termina em</label><input id="re" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} /></div>
        <div className="field"><label>Pausada</label><Switch on={paused} onChange={setPaused} label="Pausada" /></div>
      </div>
      <button className="btn" disabled={cents === null || !nextDue} onClick={save}>Salvar</button>
      <button className="btn danger" onClick={async () => {
        if (!confirm('Encerrar esta recorrente? Os lançamentos já pagos continuam.')) return;
        await deleteRecurring(rec.id);
        onClose();
        onDone('Recorrente encerrada');
      }}>Encerrar recorrente</button>
    </Sheet>
  );
}
