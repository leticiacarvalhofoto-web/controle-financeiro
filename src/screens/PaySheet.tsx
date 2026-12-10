import { useState } from 'react';
import { Sheet } from '../components/Sheet';
import { centsToInput, formatMoney, parseMoney } from '../domain/money';
import { formatDate } from '../domain/dates';
import type { Category, Recurring } from '../domain/types';
import { markPaid, skipDue } from '../db/actions';

export function recName(rec: Recurring, cat?: Category) {
  return rec.note || cat?.name || 'Recorrente';
}

export function PaySheet({ rec, cat, onClose, onDone }: { rec: Recurring; cat?: Category; onClose: () => void; onDone: (msg: string) => void }) {
  const [amount, setAmount] = useState(centsToInput(rec.amount));
  const cents = parseMoney(amount);
  const isIn = rec.type === 'in';
  return (
    <Sheet title={recName(rec, cat)} onClose={onClose}>
      <p className="muted" style={{ textAlign: 'center', margin: '4px 0 0' }}>
        Vencimento {formatDate(rec.nextDue)} · valor previsto {formatMoney(rec.amount)}
      </p>
      <div className="amount-wrap">
        <span className="cur">R$</span>
        <input className="amount-input" inputMode="decimal" value={amount} aria-label="Valor pago"
          onChange={e => setAmount(e.target.value.replace(/[^\d.,]/g, ''))} />
      </div>
      <p className="muted small" style={{ textAlign: 'center', marginTop: 0 }}>Se o valor mudou este mês, é só corrigir acima.</p>
      <button className="btn" disabled={cents === null} onClick={async () => {
        await markPaid(rec.id, cents!);
        onClose();
        onDone(isIn ? 'Recebimento registrado' : 'Pagamento registrado');
      }}>{isIn ? 'Recebi' : 'Paguei'}</button>
      <button className="btn soft" onClick={async () => {
        await skipDue(rec.id);
        onClose();
        onDone('Vencimento pulado');
      }}>Pular este vencimento</button>
    </Sheet>
  );
}
