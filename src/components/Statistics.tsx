import { useState } from 'react';
import { MONTHS, RANGE_DAYS } from '../constants';
import type { Activity, ActivityType } from '../types';
import { addDays, fmt, kd, mins, pk, stats, sumBy, typeOf, weekStart } from '../utils';
import { BarChart } from './BarChart';
import type { Bar } from './BarChart';

interface Props { acts: Activity[]; types: ActivityType[]; todayKey: string }

export function Statistics({ acts, types, todayKey }: Props) {
  const [rg, setRg] = useState('month');
  const [r1, setR1] = useState('');
  const [r2, setR2] = useState('');
  const now = pk(todayKey);
  const custom = rg === 'custom';
  const ok = !custom || (!!r1 && !!r2 && r1 <= r2);
  const from = custom ? r1 : kd(addDays(now, -(RANGE_DAYS[rg] - 1)));
  const to = custom ? r2 : todayKey;
  const L = ok ? acts.filter((a) => a.date >= from && a.date <= to) : [];
  const S = stats(L);
  const sumWhere = (f: (a: Activity) => boolean) => acts.filter(f).reduce((s, a) => s + mins(a), 0);

  const byDay = sumBy(L, (a) => a.date);
  const daily: Bar[] = [];
  if (ok) {
    const n = Math.round((pk(to).getTime() - pk(from).getTime()) / 864e5) + 1;
    for (let i = 0; i < Math.min(n, 400); i++) {
      const d = addDays(pk(from), i), k = kd(d);
      daily.push({ l: k, s: String(d.getDate()), v: byDay[k] || 0 });
    }
  }
  const wm = sumBy(L, (a) => weekStart(pk(a.date)));
  const weekly: Bar[] = Object.keys(wm).sort().map((k) => ({ l: 'tydzień od ' + k, s: `${pk(k).getDate()}.${pk(k).getMonth() + 1}`, v: wm[k] }));
  const bytype: Bar[] = Object.keys(S.tm).sort((x, y) => S.tm[y] - S.tm[x]).map((k) => ({ l: typeOf(types, k).n, s: typeOf(types, k).i, v: S.tm[k], c: typeOf(types, k).c }));
  const mm = sumBy(L, (a) => a.date.slice(0, 7));
  const months: Bar[] = Object.keys(mm).sort().map((k) => ({ l: k, s: MONTHS[+k.slice(5) - 1].slice(0, 3), v: mm[k] }));

  const topType = S.top ? typeOf(types, S.top) : null;
  const cards: Array<[string, string | number]> = [
    ['Czas w zakresie', fmt(S.tot)],
    ['Ten tydzień', fmt(sumWhere((a) => weekStart(pk(a.date)) === weekStart(now)))],
    ['Ten miesiąc', fmt(sumWhere((a) => a.date.startsWith(todayKey.slice(0, 7))))],
    ['Ten rok', fmt(sumWhere((a) => a.date.startsWith(todayKey.slice(0, 4))))],
    ['Dni aktywne', S.days],
    ['Treningi', S.n],
    ['Najczęstsza', topType && S.top ? `${topType.i} ${topType.n} (${S.cnt[S.top]}×)` : '—'],
    ['Najdłuższy', S.lg ? `${fmt(mins(S.lg))} – ${typeOf(types, S.lg.type).n}` : '—'],
    ['Dystans', `${S.dist} km`],
    ['Kalorie', S.kcal ? `${S.kcal} kcal` : 'brak danych'],
  ];
  const chart = (title: string, data: Bar[]) => (
    <div className="ch" key={title}><h3>{title}</h3><BarChart data={data} label={title} /></div>
  );

  return (
    <div>
      <div className="row" style={{ marginBottom: 10 }}>
        <select className="auto" value={rg} onChange={(e) => setRg(e.target.value)} aria-label="Zakres statystyk">
          <option value="week">Ostatni tydzień</option>
          <option value="month">Ostatni miesiąc</option>
          <option value="3m">3 miesiące</option>
          <option value="6m">6 miesięcy</option>
          <option value="year">Rok</option>
          <option value="custom">Własny zakres</option>
        </select>
        {custom && <input type="date" className="auto" value={r1} onChange={(e) => setR1(e.target.value)} aria-label="Od" />}
        {custom && <input type="date" className="auto" value={r2} onChange={(e) => setR2(e.target.value)} aria-label="Do" />}
      </div>
      {custom && !ok && <p className="mu">Wybierz datę początkową i końcową (początek nie może być po końcu).</p>}
      <div className="sg">
        {cards.map(([l, v]) => <div key={l}><span className="mu">{l}</span><b>{v}</b></div>)}
      </div>
      {L.length > 0
        ? <>{chart('Aktywność w kolejnych dniach', daily)}{chart('Czas treningów w tygodniach', weekly)}{chart('Podział według rodzaju', bytype)}{chart('Porównanie miesięcy', months)}</>
        : ok && <p className="mu">Brak aktywności w tym zakresie.</p>}
    </div>
  );
}
