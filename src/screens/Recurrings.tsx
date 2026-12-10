import { formatMoney } from '../domain/money';
import { formatDate } from '../domain/dates';
import type { Category, Recurring } from '../domain/types';
import { CatDot } from '../components/CategoryGrid';
import { FREQ_LABEL } from './EntryForm';
import { recName } from './PaySheet';

export function Recurrings({ recurrings, catById, today, onEdit, onPay, onNew }: {
  recurrings: Recurring[]; catById: Map<string, Category>; today: string;
  onEdit: (r: Recurring) => void; onPay: (r: Recurring) => void; onNew: () => void;
}) {
  const active = recurrings.filter(r => !r.endDate || r.nextDue <= r.endDate);
  const monthlyOut = active.filter(r => r.type === 'out' && !r.paused).reduce((s, r) =>
    s + (r.frequency === 'monthly' ? r.amount : r.frequency === 'weekly' ? Math.round(r.amount * 52 / 12) : Math.round(r.amount / 12)), 0);
  return (
    <>
      <h1 className="screen-title">Recorrentes</h1>
      {active.length > 0 && (
        <div className="card row" style={{ marginBottom: 14 }}>
          <span className="muted">Despesas fixas por mês (aprox.)</span><span className="spacer" /><b>{formatMoney(monthlyOut)}</b>
        </div>
      )}
      {active.length === 0 ? (
        <div className="card empty">
          Nenhuma despesa recorrente ainda.<br />Aluguel, internet, assinaturas… cadastre uma vez e o app avisa todo vencimento.
        </div>
      ) : (
        <div className="list">
          {active.map(r => {
            const cat = catById.get(r.categoryId);
            const late = !r.paused && r.nextDue < today;
            return (
              <div key={r.id} className={`item${late ? ' due overdue' : ''}`} style={{ cursor: 'pointer' }} onClick={() => onEdit(r)}>
                <CatDot cat={cat} />
                <div className="grow">
                  <div className="t">{recName(r, cat)}</div>
                  <div className="s">
                    {r.paused ? 'Pausada' : late ? <span className="badge-late">Atrasada · {formatDate(r.nextDue)}</span> : `${FREQ_LABEL[r.frequency]} · próximo ${formatDate(r.nextDue)}`}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className={`amt ${r.type === 'in' ? 'pos' : ''}`}>{formatMoney(r.amount)}</div>
                  {!r.paused && r.nextDue <= today && (
                    <button className="pay-btn" style={{ marginTop: 6 }} onClick={ev => { ev.stopPropagation(); onPay(r); }}>{r.type === 'in' ? 'Recebi' : 'Paguei'}</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <button className="btn soft" style={{ marginTop: 16 }} onClick={onNew}>+ Nova recorrente</button>
    </>
  );
}
