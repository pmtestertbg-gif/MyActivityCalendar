import { useState } from 'react';
import type { ChangeEvent, InputHTMLAttributes } from 'react';
import { CUSTOM_PLACEHOLDER } from '../constants';
import type { ActivityType, FormState } from '../types';
import { mins } from '../utils';

interface Props {
  initial: FormState;
  types: ActivityType[];
  onSave: (f: FormState) => void;
  onCancel: () => void;
}

export function ActivityForm({ initial, types, onSave, onCancel }: Props) {
  const [f, setF] = useState<FormState>(initial);
  const [error, setError] = useState('');
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((x) => ({ ...x, [k]: v }));

  const field = (k: keyof FormState, label: string, props?: InputHTMLAttributes<HTMLInputElement>, wide?: boolean) => (
    <label className={wide ? 'w' : ''}>
      {label}
      <input value={String(f[k] ?? '')} onChange={(e: ChangeEvent<HTMLInputElement>) => set(k, e.target.value as never)} {...props} />
    </label>
  );

  const submit = () => {
    if (!f.date) return setError('Wybierz datę.');
    if (mins(f) <= 0) return setError('Podaj czas trwania (godziny lub minuty).');
    if (f.type === 'custom' && !f.cn.trim()) return setError('Wpisz nazwę własnej aktywności.');
    onSave(f);
  };

  return (
    <div>
      <h2 style={{ margin: '0 0 6px', fontSize: 18 }}>{f.id ? 'Edytuj aktywność' : 'Nowa aktywność'}</h2>
      <div className="tp">
        {[...types, CUSTOM_PLACEHOLDER].map((t) => (
          <button key={t.id} className={f.type === t.id ? 'on' : ''} style={f.type === t.id ? { borderColor: t.c } : undefined} onClick={() => set('type', t.id)}>
            <span style={{ fontSize: 22 }}>{t.i}</span>{t.n}
          </button>
        ))}
      </div>
      {f.type === 'custom' && (
        <div className="fm" style={{ marginBottom: 8 }}>
          {field('cn', 'Nazwa własnej aktywności')}
          {field('ci', 'Ikona (emoji)', { maxLength: 4 })}
        </div>
      )}
      <div className="fm">
        {field('date', 'Data', { type: 'date' })}
        {field('start', 'Godzina rozpoczęcia (opcjonalnie)', { type: 'time' })}
        {field('h', 'Czas: godziny', { type: 'number', min: 0, inputMode: 'numeric' })}
        {field('m', 'Czas: minuty', { type: 'number', min: 0, max: 59, inputMode: 'numeric' })}
        {field('place', 'Miejsce', undefined, true)}
        {field('dist', 'Dystans (km)', { type: 'number', min: 0, step: '0.01', inputMode: 'decimal' })}
        {field('kcal', 'Spalone kalorie', { type: 'number', min: 0, inputMode: 'numeric' })}
        {field('steps', 'Liczba kroków', { type: 'number', min: 0, inputMode: 'numeric' })}
        {field('floors', 'Liczba pięter', { type: 'number', min: 0, inputMode: 'numeric' })}
        {field('pace', 'Średnie tempo (np. 6:15 min/km)', undefined, true)}
        <label className="w">
          Notatka
          <textarea rows={3} value={f.note} onChange={(e) => set('note', e.target.value)} />
        </label>
      </div>
      {error && <div className="err" role="alert">{error}</div>}
      <div className="row" style={{ marginTop: 12 }}>
        <button className="pri" onClick={submit}>Zapisz</button>
        <button onClick={onCancel}>Anuluj</button>
      </div>
    </div>
  );
}
