import { useState } from 'react';
import { buildPdf, buildPng } from '../export/canvas';
import { downloadBlob } from '../export/download';
import { buildCsv, buildXlsx } from '../export/tables';
import type { Activity, ActivityType } from '../types';
import { key, kd } from '../utils';

interface Props { acts: Activity[]; rest: string[]; types: ActivityType[] }
type Msg = { e?: boolean; t: string } | null;

export function ExportPanel({ acts, rest, types }: Props) {
  const now = new Date();
  const [from, setFrom] = useState(key(now.getFullYear(), now.getMonth(), 1));
  const [to, setTo] = useState(kd(new Date(now.getFullYear(), now.getMonth() + 1, 0)));
  const [fm, setFm] = useState('png');
  const [cal, setCal] = useState(true);
  const [sep, setSep] = useState<';' | ','>(';');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const ok = !!from && !!to && from <= to;
  const L = ok ? acts.filter((a) => a.date >= from && a.date <= to).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''))) : [];

  const run = async () => {
    if (!ok) { setMsg({ e: true, t: 'Wybierz poprawny zakres: data początkowa nie może być późniejsza niż końcowa.' }); return; }
    if (!L.length) { setMsg({ e: true, t: 'Brak aktywności w wybranym okresie – nie ma czego eksportować.' }); return; }
    setBusy(true); setMsg(null);
    try {
      const base = `MyActivity_${from}_${to}`;
      let name: string, blob: Blob;
      if (fm === 'csv') { name = base + '.csv'; blob = buildCsv(L, types, sep); }
      else if (fm === 'xlsx') { name = base + '.xlsx'; blob = await buildXlsx(L, types); }
      else if (fm === 'png') { name = `MyActivity_Kalendarz_${from}_${to}.png`; blob = await buildPng({ from, to, L, rest, types }); }
      else { name = `MyActivity_Raport_${from}_${to}.pdf`; blob = await buildPdf({ from, to, L, rest, types, cal }); }
      downloadBlob(name, blob);
      setMsg({ t: `Rozpoczęto pobieranie: ${name}. Jeśli przeglądarka je zablokowała, zezwól na pobieranie plików z tej strony.` });
    } catch (x) {
      setMsg({ e: true, t: 'Eksport nie powiódł się: ' + ((x as Error)?.message || String(x)) });
    }
    setBusy(false);
  };

  return (
    <div>
      <div className="ch">
        <h3>Eksport danych</h3>
        <div className="fm">
          <label>Data początkowa<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>Data końcowa<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
          <label className="w">
            Rodzaj eksportu
            <select value={fm} onChange={(e) => setFm(e.target.value)}>
              <option value="png">Obraz PNG – kalendarz miesięczny</option>
              <option value="xlsx">Excel XLSX – tabela z podsumowaniem</option>
              <option value="csv">CSV (UTF-8)</option>
              <option value="pdf">PDF – raport</option>
            </select>
          </label>
          {fm === 'csv' && (
            <label className="w">
              Separator kolumn
              <select value={sep} onChange={(e) => setSep(e.target.value as ';' | ',')}>
                <option value=";">Średnik ; (Excel w polskiej wersji)</option>
                <option value=",">Przecinek ,</option>
              </select>
            </label>
          )}
          {fm === 'pdf' && (
            <label className="w" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" className="auto" checked={cal} onChange={(e) => setCal(e.target.checked)} />
              Dołącz kalendarz miesięczny z ikonami
            </label>
          )}
        </div>
        <p className="mu">{ok ? `W wybranym okresie: ${L.length} aktywności.` : 'Wybierz poprawny zakres dat.'}</p>
        <button className="pri" disabled={busy} onClick={run}>{busy ? 'Przygotowuję plik…' : 'Eksportuj'}</button>
        {msg && <div className={msg.e ? 'err' : 'ok'} role="status" style={{ marginTop: 10 }}>{msg.t}</div>}
      </div>
    </div>
  );
}
