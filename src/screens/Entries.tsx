import { useMemo, useState } from 'react';
import { formatMoney } from '../domain/money';
import { friendlyDay, inRange, type Range } from '../domain/dates';
import { groupByDay } from '../domain/summary';
import type { Category, Entry, EntryType } from '../domain/types';
import { CatDot } from '../components/CategoryGrid';

export interface ListFilter { categoryIds: string[]; range?: Range; rangeLabel?: string }

interface Props {
  entries: Entry[];
  categories: Category[];
  catById: Map<string, Category>;
  today: string;
  filter: ListFilter;
  onFilter: (f: ListFilter) => void;
  onEdit: (e: Entry) => void;
}

export function Entries({ entries, categories, catById, today, filter, onFilter, onEdit }: Props) {
  const [type, setType] = useState<'all' | EntryType>('all');
  const [limit, setLimit] = useState(30);

  const filtered = useMemo(() => entries.filter(e =>
    (type === 'all' || e.type === type) &&
    (filter.categoryIds.length === 0 || filter.categoryIds.includes(e.categoryId)) &&
    (!filter.range || inRange(e.date, filter.range))
  ), [entries, type, filter]);
  const groups = useMemo(() => groupByDay(filtered), [filtered]);
  const active = filter.categoryIds.length > 0 || !!filter.range || type !== 'all';
  const outTotal = filtered.filter(e => e.type === 'out').reduce((s, e) => s + e.amount, 0);
  const inTotal = filtered.filter(e => e.type === 'in').reduce((s, e) => s + e.amount, 0);

  const usedCats = categories.filter(c => !c.hidden || entries.some(e => e.categoryId === c.id));
  const toggle = (id: string) => onFilter({
    ...filter,
    categoryIds: filter.categoryIds.includes(id) ? filter.categoryIds.filter(x => x !== id) : [...filter.categoryIds, id],
  });

  return (
    <>
      <h1 className="screen-title">Lançamentos</h1>
      <div className="segmented" style={{ marginBottom: 12 }}>
        <button className={type === 'all' ? 'on' : ''} onClick={() => setType('all')}>Tudo</button>
        <button className={type === 'out' ? 'on' : ''} onClick={() => setType('out')}>Saídas</button>
        <button className={type === 'in' ? 'on' : ''} onClick={() => setType('in')}>Entradas</button>
      </div>
      <div className="chips">
        {filter.range && <button className="chip on" onClick={() => onFilter({ ...filter, range: undefined, rangeLabel: undefined })}>{filter.rangeLabel} ✕</button>}
        <button className={`chip${filter.categoryIds.length === 0 ? ' on' : ''}`} onClick={() => onFilter({ ...filter, categoryIds: [] })}>Todas</button>
        {usedCats.filter(c => type === 'all' || c.type === type).map(c => (
          <button key={c.id} className={`chip${filter.categoryIds.includes(c.id) ? ' on' : ''}`} onClick={() => toggle(c.id)}>{c.emoji} {c.name}</button>
        ))}
      </div>
      {active && filtered.length > 0 && (
        <div className="card row" style={{ marginTop: 6 }}>
          <span className="muted">Total filtrado</span><span className="spacer" />
          {inTotal > 0 && <b className="pos">+{formatMoney(inTotal)}</b>}
          {outTotal > 0 && <b className="neg">−{formatMoney(outTotal)}</b>}
        </div>
      )}
      {groups.length === 0 && (
        <div className="card empty" style={{ marginTop: 14 }}>
          {entries.length === 0 ? <>Nada lançado ainda.<br />Toque no <b>+</b> para começar.</> : 'Nenhum lançamento com esses filtros.'}
        </div>
      )}
      {groups.slice(0, limit).map(g => (
        <div key={g.date} className="day">
          <div className="day-head"><span>{friendlyDay(g.date, today)}</span><span>{g.total >= 0 ? '+' : '−'}{formatMoney(Math.abs(g.total))}</span></div>
          <div className="list">
            {g.items.map(e => {
              const cat = catById.get(e.categoryId);
              return (
                <button key={e.id} className="item" onClick={() => onEdit(e)}>
                  <CatDot cat={cat} />
                  <div className="grow">
                    <div className="t">{e.note || cat?.name || 'Sem categoria'}</div>
                    {e.note && <div className="s">{cat?.name}{e.recurringId ? ' · recorrente' : ''}</div>}
                    {!e.note && e.recurringId && <div className="s">recorrente</div>}
                  </div>
                  <span className={`amt ${e.type === 'in' ? 'pos' : ''}`}>{e.type === 'in' ? '+' : '−'}{formatMoney(e.amount)}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {groups.length > limit && <button className="btn soft" style={{ marginTop: 16 }} onClick={() => setLimit(limit + 30)}>Ver mais</button>}
    </>
  );
}
