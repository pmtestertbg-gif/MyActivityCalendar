import type { Activity, ActivityType } from '../types';
import { addDays, fmt, kd, mins, pk, sortByTime, typeOf } from '../utils';
import { ActivityCard } from './ActivityCard';

interface Props {
  date: string;
  acts: Activity[];
  rest: string[];
  types: ActivityType[];
  onClose: () => void;
  onAdd: () => void;
  onEdit: (a: Activity) => void;
  onDelete: (id: string) => void;
  onCopyPrev: () => void;
  onToggleRest: () => void;
}

export function DayDetails({ date, acts, rest, types, onClose, onAdd, onEdit, onDelete, onCopyPrev, onToggleRest }: Props) {
  const list = acts.filter((a) => a.date === date).sort(sortByTime);
  const isRest = rest.includes(date);
  const hasPrev = acts.some((a) => a.date === kd(addDays(pk(date), -1)));
  const dist = list.reduce((s, a) => s + (Number(a.dist) || 0), 0);
  const kcal = list.reduce((s, a) => s + (Number(a.kcal) || 0), 0);
  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>{pk(date).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h2>
        <button onClick={onClose} aria-label="Zamknij">✕</button>
      </div>
      {isRest && <p className="mu">😴 Dzień odpoczynku</p>}
      {!list.length && !isRest && <p className="mu">Brak aktywności tego dnia. Dodaj pierwszą.</p>}
      {list.map((a) => (
        <ActivityCard key={a.id} activity={a} type={typeOf(types, a.type)} onEdit={() => onEdit(a)} onDelete={() => onDelete(a.id)} />
      ))}
      <div className="row" style={{ marginTop: 10 }}>
        <button className="pri" onClick={onAdd}>Dodaj aktywność</button>
        <button disabled={!hasPrev} onClick={onCopyPrev}>Kopiuj z poprzedniego dnia</button>
        <button onClick={onToggleRest}>{isRest ? 'Usuń oznaczenie odpoczynku' : 'Dzień odpoczynku'}</button>
      </div>
      <div className="tot">
        <div><span className="mu">Łączny czas</span><b>{fmt(list.reduce((s, a) => s + mins(a), 0))}</b></div>
        <div><span className="mu">Dystans</span><b>{+dist.toFixed(2)} km</b></div>
        <div><span className="mu">Kalorie</span><b>{kcal} kcal</b></div>
        <div><span className="mu">Aktywności</span><b>{list.length}</b></div>
      </div>
    </div>
  );
}
