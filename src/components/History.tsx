import { useState } from 'react';
import type { ReactNode } from 'react';
import { MONTHS } from '../constants';
import type { Activity, ActivityType } from '../types';
import { fmt, mins, plDate, pk, typeOf, weekStart } from '../utils';

interface Props { acts: Activity[]; types: ActivityType[]; onPick: (date: string) => void }

export function History({ acts, types, onPick }: Props) {
  const [q, setQ] = useState('');
  const [ft, setFt] = useState('');
  const qq = q.trim().toLowerCase();
  const L = acts
    .filter((a) => (!ft || a.type === ft) && (!qq || [typeOf(types, a.type).n, a.place, a.note, a.date].join(' ').toLowerCase().includes(qq)))
    .sort((x, y) => (y.date + (y.start || '')).localeCompare(x.date + (x.start || '')));
  const W: Record<string, { n: number; t: number }> = {};
  const M: Record<string, { n: number; t: number }> = {};
  L.forEach((a) => {
    const w = weekStart(pk(a.date)), m = a.date.slice(0, 7);
    W[w] = W[w] || { n: 0, t: 0 }; W[w].n++; W[w].t += mins(a);
    M[m] = M[m] || { n: 0, t: 0 }; M[m].n++; M[m].t += mins(a);
  });
  const out: ReactNode[] = [];
  let lm = '', lw = '';
  L.forEach((a) => {
    const m = a.date.slice(0, 7), w = weekStart(pk(a.date)), t = typeOf(types, a.type);
    if (m !== lm) {
      lm = m; lw = '';
      out.push(<div className="mh" key={'m' + m}>{`${MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}: ${M[m].n} tren., ${fmt(M[m].t)}`}</div>);
    }
    if (w !== lw) {
      lw = w;
      out.push(<div className="mu" key={'w' + w}>{`Tydzień od ${pk(w).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' })}: ${W[w].n} tren., ${fmt(W[w].t)}`}</div>);
    }
    out.push(
      <button key={a.id} className="card" style={{ borderLeftColor: t.c, ['--cc' as string]: t.c, width: '100%', textAlign: 'left' }} onClick={() => onPick(a.date)}>
        <b>{t.i} {t.n}</b>
        <div className="mu">{[plDate(a.date), fmt(mins(a)), a.place].filter(Boolean).join(' · ')}</div>
      </button>,
    );
  });
  return (
    <div>
      <div className="fm" style={{ marginBottom: 8 }}>
        <input type="search" value={q} placeholder="Szukaj (rodzaj, miejsce, notatka)…" onChange={(e) => setQ(e.target.value)} aria-label="Szukaj" />
        <select value={ft} onChange={(e) => setFt(e.target.value)} aria-label="Filtr rodzaju">
          <option value="">Wszystkie rodzaje</option>
          {types.map((t) => <option key={t.id} value={t.id}>{t.i} {t.n}</option>)}
        </select>
      </div>
      {L.length ? out : <p className="mu">Brak wyników.</p>}
    </div>
  );
}
