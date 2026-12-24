import type { Activity, ActivityType } from '../types';
import { daysInMonth, fmt, key, mins, plDate, shortName, sumBy, typeOf } from '../utils';

interface Props { year: number; month: number; acts: Activity[]; types: ActivityType[]; goal: number }

/** Prawa kolumna: okres, podsumowanie miesiąca z wykresem kołowym oraz cele i postępy. */
export function SummaryPanels({ year, month, acts, types, goal }: Props) {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const mine = acts.filter((a) => a.date.startsWith(prefix));
  const tm = sumBy(mine, (a) => a.type);
  const monthMin = mine.reduce((s, a) => s + mins(a), 0);
  const keys = Object.keys(tm).sort((x, y) => tm[y] - tm[x]);
  const tmax = Math.max(1, ...keys.map((k) => tm[k]));
  const dim = daysInMonth(year, month);
  const activeDays = new Set(mine.map((a) => a.date)).size;
  const dpct = Math.round((activeDays / dim) * 100);
  const pct = Math.min(100, Math.round((monthMin / Math.max(1, goal)) * 100));

  const R = 52, C = 2 * Math.PI * R;
  let off = 0;

  return (
    <div className="rt">
      <div className="pills">
        <div className="gl pill">📅 Okres: {plDate(key(year, month, 1))} – {plDate(key(year, month, dim))}</div>
        <div className="gl pill">⏱ Treningi: {mine.length} · Czas: {fmt(monthMin)}</div>
      </div>

      <div className="gl pnl">
        <h3>📊 Podsumowanie miesiąca</h3>
        {mine.length ? (
          <div className="sumrow">
            <div className="sumlist">
              {keys.slice(0, 7).map((k) => {
                const t = typeOf(types, k);
                return (
                  <div className="sr1" key={k}>
                    <div className="l"><span>{t.i} {shortName(t)}</span><span>{fmt(tm[k])}</span></div>
                    <div className="b"><i style={{ width: Math.round((tm[k] / tmax) * 100) + '%', background: t.c }} /></div>
                  </div>
                );
              })}
            </div>
            <div className="donut">
              <svg viewBox="0 0 140 140" role="img" aria-label="Suma czasu w miesiącu">
                <circle cx={70} cy={70} r={R} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth={16} />
                {keys.map((k) => {
                  const len = (tm[k] / Math.max(1, monthMin)) * C;
                  const el = (
                    <circle key={k} cx={70} cy={70} r={R} fill="none" stroke={typeOf(types, k).c} strokeWidth={16}
                      strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" />
                  );
                  off += len;
                  return el;
                })}
                <text x={70} y={60} textAnchor="middle" fontSize={12} fill="var(--mu)">Suma</text>
                <text x={70} y={88} textAnchor="middle" fontSize={28} fontWeight={800} fill="var(--tx)">{Math.floor(monthMin / 60)} h</text>
                <text x={70} y={106} textAnchor="middle" fontSize={13} fill="var(--tx)">{monthMin % 60} min</text>
              </svg>
            </div>
          </div>
        ) : <p className="mu" style={{ margin: 0 }}>W tym miesiącu nie dodano jeszcze aktywności.</p>}
      </div>

      <div className="gl pnl">
        <h3>🎯 Cele i postępy</h3>
        <div className="gr">
          <div className="l"><span>🔥 Aktywność w miesiącu</span><span>{fmt(monthMin)} / {fmt(goal)}</span></div>
          <div className="t">
            <i role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><b style={{ width: pct + '%', background: 'linear-gradient(90deg,#34d399,#a3e635)' }} /></i>
            <em>{pct}%</em>
          </div>
        </div>
        <div className="gr">
          <div className="l"><span>📆 Dni aktywne</span><span>{activeDays} / {dim}</span></div>
          <div className="t"><i><b style={{ width: dpct + '%', background: 'linear-gradient(90deg,#38bdf8,#a78bfa)' }} /></i><em>{dpct}%</em></div>
        </div>
        <div className="gr" style={{ marginBottom: 0 }}>
          <div className="l"><span>🏅 Treningi w miesiącu</span><span>{mine.length}</span></div>
        </div>
      </div>
    </div>
  );
}
