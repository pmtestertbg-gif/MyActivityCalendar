import { useState } from 'react';
import { backupName, parseBackup } from '../backup';
import type { ParseResult } from '../backup';
import { SCHEMA } from '../constants';
import type { Msg } from '../hooks/useBackupUi';
import type { Store } from '../hooks/useStore';
import type { AutoFreq, Theme } from '../types';
import { plDate } from '../utils';

interface Props {
  store: Store;
  onClose: () => void;
  backup: { text: string; setText: (t: string) => void; msg: Msg; setMsg: (m: Msg) => void; create: () => void };
}

type Pending = ({ name: string | null } & Extract<ParseResult, { data: unknown }>) | { err: string } | null;

export function Settings({ store, onClose, backup }: Props) {
  const { data } = store;
  const { custom, acts, theme, auto, goal } = data;
  const [gIn, setGIn] = useState(String(goal));
  const [pend, setPend] = useState<Pending>(null);
  const [askAll, setAskAll] = useState(false);
  const { msg, setMsg, text, setText } = backup;

  const editCustom = (id: string, patch: Partial<{ i: string; n: string; c: string }>) =>
    store.setCustom(custom.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const onText = (t: string, name: string | null) => {
    const r = parseBackup(t);
    setPend('err' in r ? { err: r.err } : { name, ...r });
    setAskAll(false);
    setMsg(null);
  };
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    f.text().then((t) => onText(t, f.name)).catch(() => setPend({ err: 'Nie udało się odczytać pliku.' }));
  };

  const restore = async (mode: 'all' | 'merge') => {
    if (!pend || 'err' in pend) return;
    try {
      const r = await store.restore(pend.data, mode);
      setGIn(String(mode === 'all' ? pend.data.goal : goal));
      setPend(null); setAskAll(false);
      setMsg({ t: mode === 'all' ? `Przywrócono całość: ${pend.data.acts.length} aktywności.` : `Połączono dane: dodano ${r.added} nowych aktywności, pominięto ${r.skipped} duplikatów.` });
    } catch (x) {
      setMsg({ e: true, t: `Przywracanie nie powiodło się, a baza pozostała bez zmian (${(x as Error)?.message || 'błąd'}).` });
    }
  };
  const undo = async () => {
    try {
      const n = await store.undoRestore();
      setMsg({ t: `Cofnięto ostatnie przywrócenie (${n} aktywności).` });
    } catch (x) {
      setMsg({ e: true, t: 'Nie udało się cofnąć: ' + ((x as Error)?.message || 'błąd') });
    }
  };

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>Ustawienia</h2>
        <button onClick={onClose} aria-label="Zamknij">✕</button>
      </div>
      <div className="fm" style={{ marginTop: 10 }}>
        <label>
          Miesięczny cel (minuty)
          <input type="number" min={1} value={gIn} onChange={(e) => setGIn(e.target.value)}
            onBlur={() => { const g = Math.max(1, +gIn || 1200); setGIn(String(g)); store.setGoal(g); }} />
        </label>
        <label>
          Motyw
          <select value={theme} onChange={(e) => store.setTheme(e.target.value as Theme)}>
            <option value="dark">Ciemny</option>
            <option value="light">Jasny</option>
          </select>
        </label>
      </div>

      <h3 style={{ marginBottom: 4 }}>Własne aktywności</h3>
      {!custom.length && <p className="mu" style={{ margin: '0 0 8px' }}>Brak własnych aktywności. Dodasz je w formularzu, wybierając „Inna aktywność”.</p>}
      {custom.map((cu) => {
        const used = acts.some((a) => a.type === cu.id);
        return (
          <div key={cu.id} className="row" style={{ marginBottom: 6 }}>
            <input className="auto" style={{ width: 52 }} value={cu.i} maxLength={4} aria-label="Ikona" onChange={(e) => editCustom(cu.id, { i: e.target.value })} />
            <input style={{ flex: 1, minWidth: 120, width: 'auto' }} value={cu.n} aria-label="Nazwa" onChange={(e) => editCustom(cu.id, { n: e.target.value })} />
            <input type="color" className="auto" style={{ width: 44, padding: 2 }} value={cu.c} aria-label="Kolor" onChange={(e) => editCustom(cu.id, { c: e.target.value })} />
            <button className="dng" disabled={used} title={used ? 'Rodzaj jest używany w aktywnościach – najpierw je usuń lub zmień' : ''}
              onClick={() => store.setCustom(custom.filter((x) => x.id !== cu.id))}>Usuń</button>
          </div>
        );
      })}

      <h3 style={{ marginBottom: 4 }}>Kopia zapasowa</h3>
      <p className="mu" style={{ margin: '0 0 8px' }}>
        Ostatnia kopia: {auto.last ? plDate(auto.last) : 'jeszcze nie wykonano'}. Kopia zawiera aktywności, własne rodzaje, cel i ustawienia.
      </p>
      <div className="row">
        <button className="pri" onClick={backup.create}>Utwórz kopię zapasową</button>
        <label className="mu">
          Przywróć kopię zapasową: <input type="file" accept=".json,application/json" onChange={onFile} className="auto" />
        </label>
      </div>
      <label className="mu" style={{ display: 'block', marginTop: 10 }}>
        Automatyczna kopia (przypomnienie)
        <select value={auto.f} onChange={(e) => store.setAuto({ f: e.target.value as AutoFreq, last: auto.last })}>
          <option value="off">Wyłączona</option>
          <option value="daily">Codziennie</option>
          <option value="weekly">Raz w tygodniu</option>
          <option value="monthly">Raz w miesiącu</option>
        </select>
      </label>
      {auto.f !== 'off' && (
        <p className="mu" style={{ margin: '6px 0 0' }}>
          Przeglądarka nie pozwala zapisać pliku w tle bez Twojej zgody. Gdy kopia będzie należna, aplikacja pokaże przypomnienie, a plik zapisze się po jednym kliknięciu.
        </p>
      )}

      {pend && ('err' in pend
        ? <div className="err" role="alert">{pend.err}</div>
        : (
          <div className="card" style={{ borderLeftColor: 'var(--ac)', marginTop: 12 }}>
            <b>{pend.name || 'Kopia z pola tekstowego'}</b>
            <div className="mu">Data kopii: {pend.data.createdAt ? new Date(pend.data.createdAt).toLocaleString('pl-PL') : 'brak (starsza kopia)'}</div>
            <div className="mu">Aktywności w kopii: {pend.data.acts.length} · struktura v{pend.from}{pend.from < SCHEMA ? ` (zmigrowana do v${SCHEMA})` : ''}</div>
            <div className="err">Uwaga: „Przywróć całość” zastąpi aktualne dane ({acts.length} aktywności). Kopia zabezpieczająca obecnych danych zostanie zapisana w przeglądarce i będzie można ją cofnąć.</div>
            <div className="row" style={{ marginTop: 8 }}>
              {!askAll
                ? <button onClick={() => setAskAll(true)}>Przywróć całość</button>
                : <><button className="dng" onClick={() => restore('all')}>Tak, zastąp dane</button><button onClick={() => setAskAll(false)}>Anuluj</button></>}
              <button onClick={() => restore('merge')}>Połącz dane</button>
              <button onClick={() => { setPend(null); setAskAll(false); }}>Odrzuć</button>
            </div>
          </div>
        ))}

      {msg && <div className={msg.e ? 'err' : 'ok'} role="status" style={{ marginTop: 10 }}>{msg.t}</div>}
      {store.hasUndo && <div style={{ marginTop: 10 }}><button onClick={undo}>Cofnij ostatnie przywrócenie</button></div>}
      {text && (
        <div style={{ marginTop: 10 }}>
          <label className="mu">
            Kopia jako tekst (do ręcznego zapisania jako {backupName()} lub wklejenia)
            <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <button style={{ marginTop: 6 }} onClick={() => onText(text, null)}>Wczytaj z pola tekstowego</button>
        </div>
      )}
    </div>
  );
}
