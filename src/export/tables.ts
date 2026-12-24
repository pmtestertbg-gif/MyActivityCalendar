import { DAY_LONG } from '../constants';
import type { Activity, ActivityType } from '../types';
import { fmt, mins, num, pk, stats, typeOf } from '../utils';

export const HEAD = ['Data', 'Dzień tygodnia', 'Rodzaj aktywności', 'Godzina rozpoczęcia', 'Czas (min)', 'Czas', 'Miejsce', 'Dystans (km)', 'Kalorie', 'Kroki', 'Piętra', 'Średnie tempo', 'Notatka'];

export type Cell = string | number | null;

export const rowOf = (a: Activity, types: ActivityType[]): Cell[] => [
  a.date, DAY_LONG[(pk(a.date).getDay() + 6) % 7], typeOf(types, a.type).n, a.start || null, mins(a), fmt(mins(a)),
  a.place || null, num(a.dist), num(a.kcal), num(a.steps), num(a.floors), a.pace || null, a.note || null,
];

/** CSV w UTF-8 z BOM (Excel poprawnie pokazuje polskie znaki). */
export function buildCsv(L: Activity[], types: ActivityType[], sep: ';' | ','): Blob {
  const re = new RegExp(`["${sep}\\n\\r]`);
  const q = (v: Cell) => {
    const s = v == null ? '' : String(v);
    return re.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const txt = '\uFEFF' + [HEAD, ...L.map((a) => rowOf(a, types))].map((r) => r.map(q).join(sep)).join('\r\n') + '\r\n';
  return new Blob([txt], { type: 'text/csv;charset=utf-8' });
}

export function summaryRows(L: Activity[]): Cell[][] {
  const S = stats(L);
  return [
    [], ['PODSUMOWANIE'], ['Liczba treningów', S.n], ['Dni aktywne', S.days], ['Łączny czas (min)', S.tot], ['Łączny czas', fmt(S.tot)],
    ['Łączny dystans (km)', S.dist], ['Suma kalorii', S.kcal], ['Suma kroków', S.steps], ['Suma pięter', S.floors],
  ];
}

export async function buildXlsx(L: Activity[], types: ActivityType[]): Promise<Blob> {
  const X = await import('xlsx');
  const aoa: Cell[][] = [HEAD, ...L.map((a) => rowOf(a, types)), ...summaryRows(L)];
  const ws = X.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [12, 14, 24, 10, 10, 12, 26, 12, 10, 10, 8, 14, 40].map((w) => ({ wch: w }));
  const wb = X.utils.book_new();
  X.utils.book_append_sheet(wb, ws, 'Aktywności');
  const out = X.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
