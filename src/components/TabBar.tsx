export type Tab = 'dash' | 'list' | 'rec' | 'settings';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'dash', label: 'Painel', icon: '📊' },
  { id: 'list', label: 'Lançamentos', icon: '📒' },
  { id: 'rec', label: 'Recorrentes', icon: '🔁' },
  { id: 'settings', label: 'Ajustes', icon: '⚙️' },
];

export function TabBar({ tab, onTab, onAdd, overdue }: { tab: Tab; onTab: (t: Tab) => void; onAdd: () => void; overdue: number }) {
  const btn = (t: (typeof TABS)[number]) => (
    <button key={t.id} className={`tab${tab === t.id ? ' on' : ''}`} onClick={() => onTab(t.id)} aria-current={tab === t.id}>
      <span className="ic">{t.icon}</span>
      {t.label}
      {t.id === 'rec' && overdue > 0 && <span className="count" aria-label={`${overdue} atrasadas`}>{overdue}</span>}
    </button>
  );
  return (
    <nav className="tabbar">
      <div className="tabbar-inner">
        {TABS.slice(0, 2).map(btn)}
        <button className="fab" onClick={onAdd} aria-label="Novo lançamento">+</button>
        {TABS.slice(2).map(btn)}
      </div>
    </nav>
  );
}
