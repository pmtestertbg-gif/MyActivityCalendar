import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { applyPlan, backupName, makeBackup, parseBackup, planRestore } from './backup';
import { getAllActs, getMeta, openDb, putAct, setMeta } from './db';
import type { Activity, AppData, BackupFile } from './types';

const sample = (): AppData => ({
  acts: Array.from({ length: 10 }, (_, i): Activity => ({
    id: 'a' + i, date: `2026-12-${String(i + 1).padStart(2, '0')}`, type: i === 9 ? 'c1' : ['swim', 'tread', 'stair', 'march', 'walk', 'bike', 'mtb', 'gym', 'hike'][i],
    start: i % 2 ? '07:30' : '', h: i === 6 ? '1' : '', m: String(20 + i), place: 'Miejsce ąęłżźć ' + i, dist: String(i + 0.5), kcal: String(100 * i), steps: '', floors: '', pace: '', note: `Notatka "${i}"; test`,
  })),
  rest: ['2026-12-20'],
  custom: [{ id: 'c1', n: 'Joga domowa', i: '🤸', c: '#94a3b8' }],
  goal: 1500, theme: 'light', auto: { f: 'weekly', last: '2026-12-10' },
});

async function seed(d: AppData) {
  await Promise.all(d.acts.map((a) => putAct(a)));
  await setMeta('rest', d.rest); await setMeta('custom', d.custom); await setMeta('goal', d.goal); await setMeta('theme', d.theme); await setMeta('auto', d.auto);
}
async function wipe() {
  const db = await openDb();
  await new Promise<void>((res, rej) => {
    const t = db.transaction(['acts', 'meta'], 'readwrite');
    t.objectStore('acts').clear(); t.objectStore('meta').clear();
    t.oncomplete = () => res(); t.onerror = () => rej(t.error);
  });
}
const sortById = (a: Activity[]) => [...a].sort((x, y) => x.id.localeCompare(y.id));

beforeEach(wipe);

describe('parseBackup', () => {
  const good = () => JSON.stringify(makeBackup(sample()));
  it('akceptuje poprawną kopię', () => {
    const r = parseBackup(good());
    expect('data' in r && r.data.acts).toHaveLength(10);
    expect('from' in r && r.from).toBe(2);
  });
  it('odrzuca uszkodzony JSON, obcy format i błędną strukturę', () => {
    expect(parseBackup('to nie json {{{')).toHaveProperty('err');
    expect(parseBackup('[]')).toHaveProperty('err');
    expect(parseBackup(JSON.stringify({ app: 'inna', acts: [] }))).toHaveProperty('err');
  });
  it('odrzuca kopię z nowszej wersji', () => {
    const r = parseBackup(JSON.stringify({ app: 'MyActivity', schema: 99, acts: [] }));
    expect('err' in r && r.err).toMatch(/nowszej/);
  });
  it('odrzuca brakujące dane, uszkodzone i zduplikowane aktywności', () => {
    const o = JSON.parse(good()) as BackupFile;
    expect('err' in parseBackup(JSON.stringify({ ...o, goal: undefined }))).toBe(true);
    expect('err' in parseBackup(JSON.stringify({ ...o, acts: [{ id: '1' }] }))).toBe(true);
    expect('err' in parseBackup(JSON.stringify({ ...o, acts: [o.acts[0], o.acts[0]] }))).toBe(true);
    expect('err' in parseBackup(JSON.stringify({ ...o, custom: [{ id: 'x' }] }))).toBe(true);
    expect('err' in parseBackup(JSON.stringify({ ...o, acts: [{ ...o.acts[0], date: '1.12.2026' }] }))).toBe(true);
  });
  it('migruje kopię v1 do v2', () => {
    const v1 = JSON.stringify({ app: 'MyActivity', v: 1, acts: [{ id: 'x', date: '2026-12-01', type: 'swim', m: '30' }], goal: 900 });
    const r = parseBackup(v1);
    expect('data' in r).toBe(true);
    if ('data' in r) {
      expect(r.from).toBe(1);
      expect(r.data.schema).toBe(2);
      expect(r.data.theme).toBe('dark');
      expect(r.data.auto).toEqual({ f: 'off', last: null });
      expect(r.data.rest).toEqual([]);
    }
  });
  it('nazwa pliku zawiera datę', () => {
    expect(backupName(new Date(2026, 11, 11))).toBe('MyActivity_Backup_2026-12-11.json');
  });
});

describe('scenariusz: 10 aktywności → kopia → usunięcie → przywrócenie', () => {
  it('przywraca wszystkie aktywności i ustawienia', async () => {
    const orig = sample();
    await seed(orig);
    const json = JSON.stringify(makeBackup({ ...orig, acts: await getAllActs<Activity>() }));
    await wipe();
    expect(await getAllActs()).toHaveLength(0);

    const r = parseBackup(json);
    if (!('data' in r)) throw new Error(r.err);
    await applyPlan(planRestore({ acts: [], rest: [], custom: [], goal: 1200, theme: 'dark', auto: { f: 'off', last: null } }, r.data, 'all'), 'all');

    expect(sortById(await getAllActs<Activity>())).toEqual(sortById(orig.acts));
    expect(await getMeta('rest', [])).toEqual(orig.rest);
    expect(await getMeta('custom', [])).toEqual(orig.custom);
    expect(await getMeta('goal', 0)).toBe(1500);
    expect(await getMeta('theme', 'dark')).toBe('light');
    expect(await getMeta('auto', null)).toEqual(orig.auto);
  });

  it('„połącz dane” pomija duplikaty i dodaje nowe', () => {
    const cur = sample();
    const incoming = makeBackup({ ...sample(), acts: [...sample().acts, { id: 'nowa', date: '2026-12-30', type: 'swim', m: '10' }], rest: ['2026-12-25'], custom: [{ id: 'c1', n: 'x', i: 'x', c: '#fff' }, { id: 'c2', n: 'Nowa', i: '🏓', c: '#000' }] });
    const p = planRestore(cur, incoming, 'merge');
    expect(p.added).toBe(1);
    expect(p.skipped).toBe(10);
    expect(p.acts.map((a) => a.id)).toEqual(['nowa']);
    expect(p.meta.rest).toEqual(['2026-12-20', '2026-12-25']);
    expect(p.meta.custom?.map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(p.meta.custom?.[0].n).toBe('Joga domowa'); // bieżące dane mają pierwszeństwo
  });
});

describe('transakcyjność przywracania', () => {
  it('błąd w trakcie zapisu wycofuje wszystko (baza bez zmian)', async () => {
    const orig = sample();
    await seed(orig);
    const broken = { acts: [{ id: 'ok', date: '2026-12-01', type: 'swim' }, { date: 'brak identyfikatora' } as unknown as Activity], meta: { goal: 5 }, added: 2, skipped: 0 };
    await expect(applyPlan(broken, 'all')).rejects.toBeTruthy();
    expect(sortById(await getAllActs<Activity>())).toEqual(sortById(orig.acts));
    expect(await getMeta('goal', 0)).toBe(1500);
  });
});
