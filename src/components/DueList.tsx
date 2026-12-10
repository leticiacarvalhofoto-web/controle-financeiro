import { formatMoney } from '../domain/money';
import { friendlyDay, formatDate } from '../domain/dates';
import type { DueItem } from '../domain/recurrence';
import type { Category, Recurring } from '../domain/types';
import { CatDot } from './CategoryGrid';
import { recName } from '../screens/PaySheet';

export function DueList({ dues, catById, today, onPay }: {
  dues: DueItem[]; catById: Map<string, Category>; today: string; onPay: (rec: Recurring) => void;
}) {
  return (
    <div className="list">
      {dues.map(d => {
        const cat = catById.get(d.rec.categoryId);
        return (
          <div key={d.rec.id + d.due} className={`due${d.status === 'overdue' ? ' overdue' : ''}`}>
            <CatDot cat={cat} />
            <div className="grow" style={{ flex: 1, minWidth: 0 }}>
              <div className="t">{recName(d.rec, cat)}</div>
              <div className="s small">
                {d.status === 'overdue'
                  ? <span className="badge-late">Atrasada · venceu {formatDate(d.due)}</span>
                  : <span className="muted">{d.status === 'today' ? 'Vence hoje' : `Vence ${friendlyDay(d.due, today).toLowerCase()}`}</span>}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="amt">{formatMoney(d.rec.amount)}</div>
              {d.payable && <button className="pay-btn" style={{ marginTop: 6 }} onClick={() => onPay(d.rec)}>{d.rec.type === 'in' ? 'Recebi' : 'Paguei'}</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
