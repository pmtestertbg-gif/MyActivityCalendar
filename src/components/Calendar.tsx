import { DAY_SHORT, MONTHS } from '../constants';
import type { Activity, ActivityType } from '../types';
import { fmt, kd, mins, monthGrid, shortName, sortByTime, typeOf } from '../utils';

interface Props {
  year: number;
  month: number;
  acts: Activity[];
  rest: string[];
  types: ActivityType[];
  todayKey: string;
  onNav: (delta: number) => void;
  onToday: () => void;
  onPick: (date: string) => void;
}

export function Calendar({ year, month, acts, rest, types, todayKey, onNav, onToday, onPick }: Props) {
  const cells = monthGrid(year, month);
  const byDate = (k: string) => acts.filter((a) => a.date === k).sort(sortByTime);

  return (
    <div className="gl mainc">
      <div className="chead">
        <button className="rb" onClick={() => onNav(-1)} aria-label="Poprzedni miesiąc">‹</button>
        <div className="mon">{MONTHS[month]} <b>{year}</b></div>
        <button className="rb" onClick={() => onNav(1)} aria-label="Następny miesiąc">›</button>
        <button className="tdy" onClick={onToday}>Dzisiaj</button>
      </div>
      <div className="grid">
        {DAY_SHORT.map((d) => <div className="dn" key={d}>{d}</div>)}
        {cells.map((d) => {
          const k = kd(d), l = byDate(k), out = d.getMonth() !== month;
          const cs = l.map((a) => typeOf(types, a.type).c);
          const wd = (d.getDay() + 6) % 7;
          const total = l.reduce((x, a) => x + mins(a), 0);
          const style = cs.length
            ? { background: `linear-gradient(135deg,${cs[0]}66,${cs[1] || cs[0]}33 65%,${cs[2] || cs[1] || cs[0]}40)`, borderColor: cs[0] }
            : undefined;
          return (
            <button
              key={k}
              style={style}
              className={'cell' + (out ? ' out' : '') + (k === todayKey ? ' today' : '')}
              onClick={() => onPick(k)}
              aria-label={`${d.getDate()} ${MONTHS[d.getMonth()]}, aktywności: ${l.length}`}
            >
              <span className="d" style={k === todayKey ? undefined : { color: wd === 5 ? 'var(--go)' : wd === 6 ? 'var(--pk)' : undefined }}>{d.getDate()}</span>
              <div className="ics">
                {l.slice(0, 4).map((a) => {
                  const t = typeOf(types, a.type);
                  return <span key={a.id} className="ic" style={{ ['--ic' as string]: t.c + 'cc', borderColor: '#fff' }}>{t.i}</span>;
                })}
                {l.length > 4 && <span className="more">+{l.length - 4}</span>}
              </div>
              {l.length > 0 && <span className="ct">{l.length === 1 ? shortName(typeOf(types, l[0].type)) : `${l.length} aktywn.`}</span>}
              {l.length > 0 && <span className="cm">{fmt(total)}</span>}
              {!l.length && rest.includes(k) && <span className="rest">😴 odpoczynek</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
