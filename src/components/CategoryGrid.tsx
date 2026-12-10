import type { Category } from '../domain/types';

export function CategoryGrid({ categories, value, onChange }: { categories: Category[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="cat-grid">
      {categories.map(c => (
        <button key={c.id} type="button" className={`cat${value === c.id ? ' on' : ''}`} style={{ background: value === c.id ? c.color + '55' : undefined }} onClick={() => onChange(c.id)}>
          <span className="e">{c.emoji}</span>
          {c.name}
        </button>
      ))}
    </div>
  );
}

export function CatDot({ cat }: { cat?: Category }) {
  return <span className="dot" style={{ background: (cat?.color ?? '#ccc') + '44' }}>{cat?.emoji ?? '•'}</span>;
}
