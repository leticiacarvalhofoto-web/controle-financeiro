import { useRef } from 'react';
import type { Category } from '../domain/types';

export function CategoryGrid({ categories, value, onChange, onDoubleTap }: {
  categories: Category[]; value: string; onChange: (id: string) => void; onDoubleTap?: (id: string) => void;
}) {
  const last = useRef<{ id: string; at: number } | null>(null);
  function tap(id: string) {
    const now = Date.now();
    const isDouble = !!onDoubleTap && last.current?.id === id && now - last.current.at < 400;
    last.current = isDouble ? null : { id, at: now };
    onChange(id);
    if (isDouble) onDoubleTap!(id);
  }
  return (
    <div className="cat-grid">
      {categories.map(c => (
        <button key={c.id} type="button" className={`cat${value === c.id ? ' on' : ''}`} style={{ background: value === c.id ? c.color + '55' : undefined }} onClick={() => tap(c.id)}>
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
