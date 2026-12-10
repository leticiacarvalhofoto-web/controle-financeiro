import { useRef, useState } from 'react';
import type { Category, EntryType } from '../domain/types';
import { exportBackup, parseBackup, toCSV } from '../domain/backup';
import { formatDate, todayISO } from '../domain/dates';
import { createCategory, exportAll, importAll, saveCategory } from '../db/actions';
import { setSetting } from '../db/db';
import { Switch } from '../components/Switch';

const NEW_COLORS = ['#b8a1d9', '#9cc5a1', '#f2b880', '#a3c4dc', '#f0a6c4', '#8fb9b5', '#e9a98b'];

async function shareOrDownload(name: string, content: string, mime: string) {
  const file = new File([content], name, { type: mime });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title: name }); return true; }
    catch (e) { if ((e as Error).name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}

export function Settings({ categories, lastBackup, onDone }: { categories: Category[]; lastBackup?: string; onDone: (msg: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [catType, setCatType] = useState<EntryType>('out');

  async function doBackup() {
    const data = await exportAll();
    const ok = await shareOrDownload(`financas-backup-${todayISO()}.json`, exportBackup(data), 'application/json');
    if (ok) { await setSetting('lastBackup', todayISO()); onDone('Backup criado'); }
  }
  async function doCSV() {
    const data = await exportAll();
    await shareOrDownload(`financas-${todayISO()}.csv`, '﻿' + toCSV(data.entries, data.categories), 'text/csv');
  }
  async function doImport(file: File) {
    setError('');
    try {
      const data = parseBackup(await file.text());
      if (!confirm(`Restaurar este backup? Ele tem ${data.entries.length} lançamentos e substitui tudo o que está no app agora.`)) return;
      await importAll(data);
      onDone('Backup restaurado');
    } catch (e) {
      setError((e as Error).message + '. Escolha um arquivo gerado por "Fazer backup".');
    }
  }
  async function rename(c: Category) {
    const name = prompt('Nome da categoria', c.name)?.trim();
    if (name) await saveCategory({ ...c, name });
  }
  async function addCat() {
    const name = prompt(catType === 'out' ? 'Nome da nova categoria de saída' : 'Nome da nova categoria de entrada')?.trim();
    if (!name) return;
    const count = categories.length;
    await createCategory(name, catType, '🏷️', NEW_COLORS[count % NEW_COLORS.length]);
    onDone('Categoria criada');
  }

  return (
    <>
      <h1 className="screen-title">Ajustes</h1>

      <h2 className="section-title">Backup</h2>
      <div className="card">
        <p className="small muted" style={{ marginTop: 0 }}>
          Seus dados ficam só neste iPhone. Salve um backup no app Arquivos ou no iCloud Drive de vez em quando.
          {lastBackup ? ` Último backup: ${formatDate(lastBackup)}.` : ' Nenhum backup feito ainda.'}
        </p>
        <button className="btn" onClick={doBackup}>Fazer backup</button>
        <button className="btn soft" onClick={() => fileRef.current?.click()}>Restaurar backup</button>
        <button className="btn soft" onClick={doCSV}>Exportar planilha (CSV)</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) void doImport(f); e.target.value = ''; }} />
        {error && <p className="error">{error}</p>}
      </div>

      <h2 className="section-title">Categorias</h2>
      <div className="segmented" style={{ marginBottom: 10 }}>
        <button className={catType === 'out' ? 'on' : ''} onClick={() => setCatType('out')}>Saídas</button>
        <button className={catType === 'in' ? 'on' : ''} onClick={() => setCatType('in')}>Entradas</button>
      </div>
      <div className="list">
        {categories.filter(c => c.type === catType).map(c => (
          <div key={c.id} className="item">
            <span className="dot" style={{ background: c.color + '44' }}>{c.emoji}</span>
            <button className="grow" style={{ textAlign: 'left', opacity: c.hidden ? 0.45 : 1 }} onClick={() => rename(c)}>
              <div className="t">{c.name}</div>
              <div className="s">{c.hidden ? 'Escondida' : 'Toque para renomear'}</div>
            </button>
            {!c.fixed && <Switch on={!c.hidden} onChange={v => saveCategory({ ...c, hidden: !v })} label={`Mostrar ${c.name}`} />}
          </div>
        ))}
      </div>
      <button className="btn soft" style={{ marginTop: 12 }} onClick={addCat}>+ Nova categoria</button>

      <div className="about">
        <div style={{ fontSize: 30 }}>📊</div>
        <b>Controle Financeiro</b><br />
        Versão 1.0<br />
        Criado por <b>Renon Martins</b><br />
        <span className="small">Seus dados não saem deste aparelho.</span>
      </div>
    </>
  );
}
