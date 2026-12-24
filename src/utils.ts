import { UNKNOWN_TYPE } from './constants';
import type { Activity, ActivityType, FormState, Stats } from './types';

export const pad = (n: number) => String(n).padStart(2, '0');
/** Klucz daty RRRR-MM-DD; miesiąc 0–11. */
export const key = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
export const kd = (d: Date) => key(d.getFullYear(), d.getMonth(), d.getDate());
export const pk = (s: string) => {
  const p = s.split('-');
  return new Date(+p[0], +p[1] - 1, +p[2]);
};
const n0 = (v: unknown) => Number(v) || 0;
export const mins = (a: { h?: unknown; m?: unknown }) => n0(a.h) * 60 + n0(a.m);
export const fmt = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
/** Poniedziałek tygodnia, w którym jest data. */
export const weekStart = (d: Date) => kd(addDays(d, -((d.getDay() + 6) % 7)));
export const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
export const num = (v: unknown): number | null => (v === '' || v == null || isNaN(+v) ? null : +v);
export const sortByTime = (a: Activity, b: Activity) => (a.start || '99').localeCompare(b.start || '99');
export const typeOf = (types: ActivityType[], id: string): ActivityType => types.find((t) => t.id === id) || UNKNOWN_TYPE;
export const shortName = (t: ActivityType) => t.n.split(' – ')[0];

/** Komórki kalendarza miesięcznego: pełne tygodnie od poniedziałku. */
export function monthGrid(y: number, m: number): Date[] {
  const off = (new Date(y, m, 1).getDay() + 6) % 7;
  const weeks = Math.ceil((off + daysInMonth(y, m)) / 7);
  const cells: Date[] = [];
  for (let i = 0; i < weeks * 7; i++) cells.push(new Date(y, m, 1 - off + i));
  return cells;
}

/** Miesiące (rok, 0–11) pomiędzy dwiema datami RRRR-MM-DD włącznie. */
export function monthsIn(a: string, b: string): Array<{ y: number; m: number }> {
  const out: Array<{ y: number; m: number }> = [];
  let y = +a.slice(0, 4), m = +a.slice(5, 7) - 1;
  const ey = +b.slice(0, 4), em = +b.slice(5, 7) - 1;
  while (y < ey || (y === ey && m <= em)) {
    out.push({ y, m });
    m++;
    if (m > 11) { m = 0; y++; }
  }
  return out;
}

export function sumBy(L: Activity[], keyFn: (a: Activity) => string): Record<string, number> {
  const o: Record<string, number> = {};
  L.forEach((a) => { const k = keyFn(a); o[k] = (o[k] || 0) + mins(a); });
  return o;
}

export function stats(L: Activity[]): Stats {
  const cnt: Record<string, number> = {};
  const tm: Record<string, number> = {};
  L.forEach((a) => { cnt[a.type] = (cnt[a.type] || 0) + 1; tm[a.type] = (tm[a.type] || 0) + mins(a); });
  const top = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x])[0];
  const lg = L.reduce<Activity | null>((m, a) => (!m || mins(a) > mins(m) ? a : m), null);
  const sm = (k: 'dist' | 'kcal' | 'steps' | 'floors') => L.reduce((s, a) => s + n0(a[k]), 0);
  return {
    tot: L.reduce((s, a) => s + mins(a), 0), cnt, tm, top, lg,
    days: new Set(L.map((a) => a.date)).size,
    dist: +sm('dist').toFixed(2), kcal: sm('kcal'), steps: sm('steps'), floors: sm('floors'), n: L.length,
  };
}

export const blankForm = (date: string, type = 'swim'): FormState => ({
  id: null, type, date, start: '', h: '', m: '', place: '', dist: '', kcal: '', steps: '', floors: '', pace: '', note: '', cn: '', ci: '➕',
});

export const activityToForm = (a: Activity): FormState => ({
  ...blankForm(a.date, a.type),
  id: a.id,
  start: a.start ?? '', h: String(a.h ?? ''), m: String(a.m ?? ''), place: a.place ?? '',
  dist: String(a.dist ?? ''), kcal: String(a.kcal ?? ''), steps: String(a.steps ?? ''), floors: String(a.floors ?? ''),
  pace: a.pace ?? '', note: a.note ?? '',
});

export const formToActivity = (f: FormState, id: string, type: string): Activity => {
  const { cn: _cn, ci: _ci, ...rest } = f;
  void _cn; void _ci;
  return { ...rest, id, type };
};

export const plDate = (s: string) => pk(s).toLocaleDateString('pl-PL');
