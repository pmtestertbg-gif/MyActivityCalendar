import { describe, expect, it } from 'vitest';
import { BUILTIN_TYPES } from '../constants';
import type { Activity } from '../types';
import { HEAD, buildCsv, buildXlsx } from './tables';

const L: Activity[] = [
  { id: '1', date: '2026-12-05', type: 'walk', h: 1, m: 10, place: 'Park', dist: '5.5', steps: '7000', note: 'Cudzysłów "test"; średnik' },
  { id: '2', date: '2026-12-02', type: 'tread', m: '20', place: 'Siłownia ąęłżźć', kcal: '210', pace: '6:40', note: 'Wiersz\nz nową linią' },
];

describe('CSV', () => {
  it('ma BOM UTF-8, polskie znaki i poprawne cytowanie', async () => {
    const blob = buildCsv(L, BUILTIN_TYPES, ';');
    const buf = new Uint8Array(await blob.arrayBuffer());
    expect([...buf.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const txt = new TextDecoder('utf-8', { ignoreBOM: true }).decode(buf).slice(1);
    expect(txt).toContain('Siłownia ąęłżźć');
    expect(txt).toContain('"Cudzysłów ""test""; średnik"');
    expect(txt).toContain('"Wiersz\nz nową linią"');
    expect(txt.split('\r\n')[0]).toBe(HEAD.join(';'));
  });
  it('obsługuje separator przecinek', async () => {
    const txt = await buildCsv(L, BUILTIN_TYPES, ',').text();
    expect(txt).toContain(HEAD.join(','));
    expect(txt).toContain('"Cudzysłów ""test""; średnik"');
  });
});

describe('XLSX', () => {
  it('zawiera tabelę i podsumowanie na końcu', async () => {
    const X = await import('xlsx');
    const blob = await buildXlsx(L, BUILTIN_TYPES);
    const wb = X.read(await blob.arrayBuffer(), { type: 'array' });
    const rows = X.utils.sheet_to_json<unknown[]>(wb.Sheets['Aktywności'], { header: 1, blankrows: true });
    expect(rows[0]).toEqual(HEAD);
    expect(rows[1][0]).toBe('2026-12-05');
    expect(rows[1][2]).toBe('Chodzenie');
    expect(rows[1][4]).toBe(70);
    expect(rows[1][7]).toBe(5.5);
    expect(rows[1][9]).toBe(7000);
    const flat = rows.flat();
    expect(flat).toContain('PODSUMOWANIE');
    const sum = rows.find((r) => r[0] === 'Łączny czas (min)');
    expect(sum?.[1]).toBe(90);
    expect(rows.find((r) => r[0] === 'Liczba treningów')?.[1]).toBe(2);
  });
});
