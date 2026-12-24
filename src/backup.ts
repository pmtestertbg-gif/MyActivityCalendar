import { AUTO0, SCHEMA } from './constants';
import { getMeta, openDb, setMeta } from './db';
import type { Activity, ActivityType, AppData, AutoCfg, BackupFile, Theme } from './types';
import { kd } from './utils';

export const backupName = (d = new Date()) => `MyActivity_Backup_${kd(d)}.json`;

export const makeBackup = (c: AppData): BackupFile => ({
  app: 'MyActivity', schema: SCHEMA, createdAt: new Date().toISOString(),
  acts: c.acts, rest: c.rest, custom: c.custom, goal: c.goal, theme: c.theme, auto: c.auto,
});

export type ParseResult = { err: string } | { data: BackupFile; from: number };

/** Waliduje plik kopii i migruje starsze wersje struktury do bieżącej. */
export function parseBackup(txt: string): ParseResult {
  let o: any;
  try { o = JSON.parse(txt); } catch { return { err: 'Plik nie jest poprawnym JSON-em (jest uszkodzony albo to inny format).' }; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { err: 'Nieprawidłowa struktura pliku.' };
  if (String(o.app || '').toLowerCase() !== 'myactivity') return { err: 'To nie jest kopia MyActivity Calendar.' };
  const v = +o.schema || +o.v || 1;
  if (v > SCHEMA) return { err: `Kopia pochodzi z nowszej wersji aplikacji (schemat v${v}). Zaktualizuj aplikację.` };
  if (v < 2) {
    // migracja v1 -> v2: dodano ustawienia automatycznej kopii i motyw
    o = { app: 'MyActivity', schema: 2, createdAt: o.createdAt || null, acts: o.acts, rest: o.rest || [], custom: o.custom || [], goal: o.goal || 1200, theme: o.theme || 'dark', auto: o.auto || AUTO0 };
  }
  const miss = ['acts', 'rest', 'custom', 'goal', 'theme'].filter((k) => o[k] === undefined);
  if (miss.length) return { err: `Brakuje wymaganych danych: ${miss.join(', ')}.` };
  if (!Array.isArray(o.acts) || !Array.isArray(o.rest) || !Array.isArray(o.custom)) return { err: 'Nieprawidłowy format list danych.' };
  const dr = /^\d{4}-\d{2}-\d{2}$/;
  const bad = o.acts.findIndex((a: any) => !a || typeof a.id !== 'string' || !dr.test(a.date || '') || typeof a.type !== 'string');
  if (bad >= 0) return { err: `Aktywność nr ${bad + 1} jest uszkodzona (brak identyfikatora, daty lub rodzaju).` };
  if (new Set(o.acts.map((a: Activity) => a.id)).size !== o.acts.length) return { err: 'W kopii są zduplikowane identyfikatory aktywności.' };
  if (o.custom.some((c: any) => !c || !c.id || !c.n)) return { err: 'Uszkodzone własne rodzaje aktywności.' };
  return { data: o as BackupFile, from: v };
}

export type RestoreMode = 'all' | 'merge';
export interface RestorePlan {
  acts: Activity[];
  meta: Partial<{ rest: string[]; custom: ActivityType[]; goal: number; theme: Theme; auto: AutoCfg }>;
  added: number;
  skipped: number;
}

/** all = zastąp całość; merge = dodaj tylko aktywności o nieznanych identyfikatorach. */
export function planRestore(cur: AppData, d: BackupFile, mode: RestoreMode): RestorePlan {
  if (mode === 'all') {
    return { acts: d.acts, meta: { rest: d.rest, custom: d.custom, goal: d.goal, theme: d.theme, auto: d.auto || AUTO0 }, added: d.acts.length, skipped: 0 };
  }
  const have = new Set(cur.acts.map((a) => a.id));
  const nw = d.acts.filter((a) => !have.has(a.id));
  return {
    acts: nw,
    meta: {
      rest: [...new Set(cur.rest.concat(d.rest))],
      custom: cur.custom.concat(d.custom.filter((c) => !cur.custom.some((x) => x.id === c.id))),
    },
    added: nw.length, skipped: d.acts.length - nw.length,
  };
}

/** Zapis w jednej transakcji: przy błędzie wszystko jest wycofywane i baza zostaje bez zmian. */
export function applyPlan(p: RestorePlan, mode: RestoreMode): Promise<void> {
  return openDb().then((db) => new Promise<void>((res, rej) => {
    const t = db.transaction(['acts', 'meta'], 'readwrite');
    t.oncomplete = () => res();
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error || new Error('Transakcja przerwana'));
    try {
      const a = t.objectStore('acts'), m = t.objectStore('meta');
      if (mode === 'all') a.clear();
      p.acts.forEach((x) => a.put(x));
      (Object.keys(p.meta) as Array<keyof RestorePlan['meta']>).forEach((k) => m.put({ k, v: p.meta[k] }));
    } catch (e) {
      try { t.abort(); } catch { /* transakcja już zakończona */ }
      rej(e);
    }
  }));
}

export const saveUndo = (c: AppData) => setMeta('undo', makeBackup(c));
export const loadUndo = () => getMeta<BackupFile | null>('undo', null);
