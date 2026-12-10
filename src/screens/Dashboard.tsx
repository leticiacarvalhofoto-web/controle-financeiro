import { useMemo, useState } from 'react';
import { formatMoney } from '../domain/money';
import { periodLabel, rangeOf, shiftPeriod, type PeriodKind, type Range } from '../domain/dates';
import { summarize } from '../domain/summary';
import type { DueItem } from '../domain/recurrence';
import type { Category, Entry, Recurring } from '../domain/types';
import { DueList } from '../components/DueList';

interface Props {
  entries: Entry[];
  catById: Map<string, Category>;
  dues: DueItem[];
  today: string;
  showBackupNotice: boolean;
  onPay: (rec: Recurring) => void;
  onOpenCategory: (categoryId: string, range: Range, label: string) => void;
  onGoSettings: () => void;
}

export function Dashboard({ entries, catById, dues, today, showBackupNotice, onPay, onOpenCategory, onGoSettings }: Props) {
  const [kind, setKind] = useState<PeriodKind>('month');
  const [anchor, setAnchor] = useState(today);
  const range = rangeOf(kind, anchor);
  const label = periodLabel(kind, anchor);
  const s = useMemo(() => summarize(entries, range), [entries, range.start, range.end]);
  const isCurrent = today >= range.start && today <= range.end;
  const max = s.byCategory[0]?.cents ?? 0;

  return (
    <>
      <h1 className="screen-title">Para onde foi o dinheiro</h1>
      {showBackupNotice && (
        <button className="notice" style={{ width: '100%', textAlign: 'left' }} onClick={onGoSettings}>
          <span style={{ fontSize: 24 }}>💾</span>
          <span><b>Hora de um backup</b><br /><span className="small muted">Seus dados ficam só neste celular. Toque para salvar uma cópia.</span></span>
        </button>
      )}
      <div className="segmented" role="tablist">
        <button className={kind === 'week' ? 'on' : ''} onClick={() => { setKind('week'); setAnchor(today); }}>Semana</button>
        <button className={kind === 'month' ? 'on' : ''} onClick={() => { setKind('month'); setAnchor(today); }}>Mês</button>
      </div>
      <div className="period">
        <button className="icon-btn" aria-label="Período anterior" onClick={() => setAnchor(shiftPeriod(kind, anchor, -1))}>‹</button>
        <button className="label" onClick={() => setAnchor(today)}>{isCurrent ? (kind === 'week' ? 'Esta semana' : label[0].toUpperCase() + label.slice(1)) : label}</button>
        <button className="icon-btn" aria-label="Próximo período" disabled={isCurrent} onClick={() => setAnchor(shiftPeriod(kind, anchor, 1))}>›</button>
      </div>
      <div className="totals">
        <div className="total in"><div className="k">Entrou</div><div className="v">{formatMoney(s.inCents)}</div></div>
        <div className="total out"><div className="k">Saiu</div><div className="v">{formatMoney(s.outCents)}</div></div>
        <div className="total bal"><div className="k">Saldo do período</div><div className={`v ${s.balance >= 0 ? 'pos' : 'neg'}`}>{formatMoney(s.balance)}</div></div>
      </div>

      {dues.length > 0 && (
        <>
          <h2 className="section-title">Vence em breve</h2>
          <DueList dues={dues} catById={catById} today={today} onPay={onPay} />
        </>
      )}

      <h2 className="section-title">Gastos por categoria</h2>
      {s.byCategory.length === 0 ? (
        <div className="card empty">Nenhum gasto {kind === 'week' ? 'nesta semana' : 'neste mês'}.<br />Toque no <b>+</b> para lançar.</div>
      ) : (
        <div className="card bars">
          {s.byCategory.map(({ categoryId, cents }) => {
            const cat = catById.get(categoryId);
            const pct = Math.round((cents / s.outCents) * 100);
            return (
              <button key={categoryId} className="bar-row" onClick={() => onOpenCategory(categoryId, range, label)}>
                <span className="bar-name">{cat?.emoji} {cat?.name ?? 'Sem categoria'}</span>
                <span className="bar-val">{formatMoney(cents)}<span className="bar-pct">{pct}%</span></span>
                <span className="bar-track"><span className="bar-fill" style={{ display: 'block', width: `${Math.max(3, (cents / max) * 100)}%`, background: cat?.color ?? '#ccc' }} /></span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
