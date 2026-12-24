import { useState } from 'react';
import appLogo from './assets/app-logo.webp';
import pmLogo from './assets/pm-logo.webp';
import { ActivityForm } from './components/ActivityForm';
import { Calendar } from './components/Calendar';
import { DayDetails } from './components/DayDetails';
import { ExportPanel } from './components/ExportPanel';
import { History } from './components/History';
import { Settings } from './components/Settings';
import { Statistics } from './components/Statistics';
import { SummaryPanels } from './components/SummaryPanels';
import { BUILTIN_TYPES, QUICK_ADD } from './constants';
import { useBackupUi } from './hooks/useBackupUi';
import { useStore } from './hooks/useStore';
import type { ActivityType, FormState, Tab } from './types';
import { activityToForm, blankForm, kd, pk, typeOf } from './utils';

const NAV: Array<[Tab, string, string]> = [['cal', '📅', 'Kalendarz'], ['hist', '🏃', 'Aktywności'], ['stat', '📊', 'Statystyki'], ['exp', '📄', 'Eksport']];

export default function App() {
  const store = useStore();
  const now = new Date();
  const todayKey = kd(now);
  const [cur, setCur] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [tab, setTab] = useState<Tab>('cal');
  const [sel, setSel] = useState<string | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [sets, setSets] = useState(false);
  const backup = useBackupUi(store, todayKey);

  if (!store.ready) return <div className="app">Wczytywanie…</div>;

  const { acts, rest, custom, goal, auto } = store.data;
  const types: ActivityType[] = BUILTIN_TYPES.concat(custom);
  const go = (n: number) => { const d = new Date(cur.y, cur.m + n, 1); setCur({ y: d.getFullYear(), m: d.getMonth() }); };
  const due = auto.f !== 'off' && (!auto.last || (pk(todayKey).getTime() - pk(auto.last).getTime()) / 864e5 >= { daily: 1, weekly: 7, monthly: 30 }[auto.f]);
  const dialog = sel || sets || form;

  const closeAll = () => { setSel(null); setSets(false); };
  const body = sets ? (
    <Settings store={store} onClose={() => setSets(false)} backup={backup} />
  ) : form ? (
    <ActivityForm key={form.id || 'new'} initial={form} types={types} onCancel={() => setForm(null)}
      onSave={(f) => { setSel(store.submitForm(f)); setForm(null); }} />
  ) : sel ? (
    <DayDetails date={sel} acts={acts} rest={rest} types={types} onClose={() => setSel(null)}
      onAdd={() => setForm(blankForm(sel))} onEdit={(a) => setForm(activityToForm(a))} onDelete={store.removeActivity}
      onCopyPrev={() => store.copyFromPreviousDay(sel)} onToggleRest={() => store.toggleRest(sel)} />
  ) : null;

  return (
    <div className="app">
      <div className="hdr">
        <img className="ico" src={appLogo} alt="Logo aplikacji" />
        <h1 className="ttl">Mój Kalendarz<span>Aktywności</span></h1>
        <div className="pmb">
          <img className="pm" src={pmLogo} alt="PM Miker Studio – Pomysły zmieniam w kod" />
          <span>Twórca: PM Miker Studio</span>
        </div>
      </div>
      {store.error && <div className="err" role="alert">{store.error}</div>}
      {due && (
        <div className="ban" role="status">
          <b>Czas na kopię zapasową. </b>Przeglądarka nie zapisze pliku sama – kliknij, aby ją utworzyć.{' '}
          <button className="pri" onClick={() => { setSets(true); backup.create(); }}>Utwórz kopię teraz</button>
        </div>
      )}
      <div className="lay">
        <nav className="gl side" aria-label="Menu">
          {NAV.map(([id, icon, label]) => (
            <button key={id} className={'sn' + (tab === id ? ' on' : '')} onClick={() => setTab(id)}><span className="e">{icon}</span>{label}</button>
          ))}
          <button className="sn" aria-label="Ustawienia" onClick={() => setSets(true)}><span className="e">⚙️</span>Ustawienia i kopia</button>
        </nav>

        {tab === 'cal' && (
          <Calendar year={cur.y} month={cur.m} acts={acts} rest={rest} types={types} todayKey={todayKey}
            onNav={go} onToday={() => setCur({ y: now.getFullYear(), m: now.getMonth() })} onPick={setSel} />
        )}
        {tab !== 'cal' && (
          <div className="gl mainc wide">
            {tab === 'stat' && <Statistics acts={acts} types={types} todayKey={todayKey} />}
            {tab === 'hist' && <History acts={acts} types={types} onPick={setSel} />}
            {tab === 'exp' && <ExportPanel acts={acts} rest={rest} types={types} />}
          </div>
        )}
        {tab === 'cal' && <SummaryPanels year={cur.y} month={cur.m} acts={acts} types={types} goal={goal} />}

        <div className="gl qa">
          <button className="add" onClick={() => setForm(blankForm(todayKey))}>+ Dodaj aktywność</button>
          {QUICK_ADD.map(([id, label]) => {
            const t = id === 'custom' ? { i: '•••', c: '#94a3b8' } : typeOf(types, id);
            return (
              <button key={id} className="qb" style={{ ['--qc' as string]: t.c }} onClick={() => setForm(blankForm(todayKey, id))}>
                <span className="e">{t.i}</span>{label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="foot"><span className="mu">MyActivity Calendar – stworzone przez PM Miker Studio</span></div>

      {dialog && (
        <div className="ov" onMouseDown={(e) => { if (e.target === e.currentTarget && !form) closeAll(); }}>
          <div className="pn" role="dialog" aria-modal="true">{body}</div>
        </div>
      )}
    </div>
  );
}
