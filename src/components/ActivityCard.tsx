import { useState } from 'react';
import type { Activity, ActivityType } from '../types';
import { fmt, mins } from '../utils';

interface Props {
  activity: Activity;
  type: ActivityType;
  onEdit: () => void;
  onDelete: () => void;
}

export function ActivityCard({ activity: a, type: t, onEdit, onDelete }: Props) {
  const [confirm, setConfirm] = useState(false);
  const extra = [
    a.dist && `${a.dist} km`, a.kcal && `${a.kcal} kcal`, a.steps && `${a.steps} kroków`, a.floors && `${a.floors} pięter`, a.pace && `tempo ${a.pace}`,
  ].filter(Boolean).join(' · ');
  const meta = [fmt(mins(a)), a.start && `od ${a.start}`, a.place].filter(Boolean).join(' · ');
  return (
    <div className="card" style={{ borderLeftColor: t.c, ['--cc' as string]: t.c }}>
      <h3>{t.i} {t.n}</h3>
      <div className="mu">{meta}</div>
      {extra && <div className="mu">{extra}</div>}
      {a.note && <div style={{ marginTop: 4 }}>{a.note}</div>}
      <div className="row" style={{ marginTop: 8 }}>
        <button onClick={onEdit}>Edytuj</button>
        {confirm ? (
          <>
            <button className="dng" onClick={() => { onDelete(); setConfirm(false); }}>Tak, usuń</button>
            <button onClick={() => setConfirm(false)}>Anuluj</button>
          </>
        ) : (
          <button className="dng" onClick={() => setConfirm(true)}>Usuń</button>
        )}
      </div>
    </div>
  );
}
