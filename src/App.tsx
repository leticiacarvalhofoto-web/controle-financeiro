import { useEffect, useMemo, useRef, useState } from 'react';
import { TabBar, type Tab } from './components/TabBar';
import { Dashboard } from './screens/Dashboard';
import { Entries, type ListFilter } from './screens/Entries';
import { Recurrings } from './screens/Recurrings';
import { Settings } from './screens/Settings';
import { EntryForm } from './screens/EntryForm';
import { PaySheet } from './screens/PaySheet';
import { RecurringSheet } from './screens/RecurringSheet';
import { useCategories, useEntries, useRecurrings, useSetting } from './db/hooks';
import { ensureSeed } from './db/seed';
import { addDays } from './domain/dates';
import { useToday } from './lib/useToday';
import { collectDues } from './domain/recurrence';
import type { Entry, Recurring } from './domain/types';
import { parseLaunchHash, launchUrlToHash, type Prefill } from './domain/notification';
import { Capacitor } from '@capacitor/core';
import { App as NativeApp } from '@capacitor/app';

type SheetState =
  | { kind: 'entry'; entry?: Entry; recurring?: boolean; prefill?: Prefill }
  | { kind: 'pay'; rec: Recurring }
  | { kind: 'rec'; rec: Recurring }
  | null;

interface Toast { msg: string; undo?: () => void }

export default function App() {
  const [tab, setTab] = useState<Tab>('dash');
  const [sheet, setSheetRaw] = useState<SheetState>(null);
  const setSheet = (s: SheetState) => { if (s) setToast(null); setSheetRaw(s); };
  const [filter, setFilter] = useState<ListFilter>({ categoryIds: [] });
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number>();

  useEffect(() => { void ensureSeed(); }, []);

  // Link vindo do app Atalhos: #lancar?texto=... ou #lancar?valor=..&desc=..
  useEffect(() => {
    const check = () => {
      const prefill = parseLaunchHash(window.location.hash);
      if (!prefill) return;
      history.replaceState(null, '', window.location.pathname + window.location.search);
      setSheetRaw({ kind: 'entry', prefill });
    };
    check();
    // App instalado (SideStore): o Atalhos abre financas://lancar?texto=...
    const openUrl = (url?: string) => {
      const hash = url ? launchUrlToHash(url) : null;
      if (!hash) return;
      const prefill = parseLaunchHash(hash);
      if (prefill) setSheetRaw({ kind: 'entry', prefill });
    };
    let removeNative: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) {
      void NativeApp.getLaunchUrl().then(r => openUrl(r?.url));
      void NativeApp.addListener('appUrlOpen', e => openUrl(e.url)).then(h => { removeNative = () => { void h.remove(); }; });
    }
    window.addEventListener('hashchange', check);
    document.addEventListener('visibilitychange', check);
    return () => { removeNative?.(); window.removeEventListener('hashchange', check); document.removeEventListener('visibilitychange', check); };
  }, []);

  const categories = useCategories();
  const entries = useEntries();
  const recurrings = useRecurrings();
  const lastBackup = useSetting<string>('lastBackup');
  const today = useToday();
  const catById = useMemo(() => new Map(categories.map(c => [c.id, c])), [categories]);
  const { dues, overdue } = useMemo(() => collectDues(recurrings, today, 7), [recurrings, today]);
  const showBackupNotice = entries.length >= 5 && (!lastBackup || lastBackup < addDays(today, -30));

  function notify(msg: string, undo?: () => void) {
    window.clearTimeout(toastTimer.current);
    setToast({ msg, undo });
    toastTimer.current = window.setTimeout(() => setToast(null), 4000);
  }

  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  return (
    <div className="app">
      {tab === 'dash' && (
        <Dashboard
          key={today}
          entries={entries} catById={catById} dues={dues} today={today} showBackupNotice={showBackupNotice}
          onPay={rec => setSheet({ kind: 'pay', rec })}
          onOpenCategory={(id, range, label) => { setFilter({ categoryIds: [id], range, rangeLabel: label }); setTab('list'); }}
          onGoSettings={() => setTab('settings')}
        />
      )}
      {tab === 'list' && (
        <Entries entries={entries} categories={categories} catById={catById} today={today}
          filter={filter} onFilter={setFilter} onEdit={entry => setSheet({ kind: 'entry', entry })} />
      )}
      {tab === 'rec' && (
        <Recurrings recurrings={recurrings} catById={catById} today={today}
          onEdit={rec => setSheet({ kind: 'rec', rec })} onPay={rec => setSheet({ kind: 'pay', rec })}
          onNew={() => setSheet({ kind: 'entry', recurring: true })} />
      )}
      {tab === 'settings' && <Settings categories={categories} lastBackup={lastBackup} onDone={notify} />}

      <TabBar tab={tab} onTab={setTab} onAdd={() => setSheet({ kind: 'entry' })} overdue={overdue} />

      {sheet?.kind === 'entry' && (
        <EntryForm categories={categories} entry={sheet.entry} startRecurring={sheet.recurring} prefill={sheet.prefill} onClose={() => setSheet(null)} onDone={notify} />
      )}
      {sheet?.kind === 'pay' && (
        <PaySheet rec={sheet.rec} cat={catById.get(sheet.rec.categoryId)} onClose={() => setSheet(null)} onDone={notify} />
      )}
      {sheet?.kind === 'rec' && (
        <RecurringSheet rec={sheet.rec} categories={categories} onClose={() => setSheet(null)} onDone={notify} />
      )}
      {toast && (
        <div className="toast" role="status">
          <span style={{ flex: 1 }}>{toast.msg}</span>
          {toast.undo && <button onClick={() => { toast.undo!(); setToast(null); }}>Desfazer</button>}
        </div>
      )}
    </div>
  );
}
