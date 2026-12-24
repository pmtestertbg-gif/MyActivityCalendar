import { useCallback, useEffect, useState } from 'react';
import { applyPlan, loadUndo, makeBackup, parseBackup, planRestore, saveUndo } from '../backup';
import type { RestoreMode } from '../backup';
import { AUTO0, DEFAULT_GOAL } from '../constants';
import { deleteAct, getAllActs, getMeta, putAct, setMeta } from '../db';
import type { Activity, ActivityType, AppData, AutoCfg, BackupFile, FormState, Theme } from '../types';
import { formToActivity, kd, pk, uid } from '../utils';

export interface Store {
  ready: boolean;
  error: string;
  data: AppData;
  hasUndo: boolean;
  saveActivity: (a: Activity) => void;
  removeActivity: (id: string) => void;
  /** Zapisuje aktywność z formularza (tworzy własny rodzaj, jeśli trzeba). Zwraca datę. */
  submitForm: (f: FormState) => string;
  copyFromPreviousDay: (date: string) => void;
  toggleRest: (date: string) => void;
  setCustom: (c: ActivityType[]) => void;
  setGoal: (g: number) => void;
  setTheme: (t: Theme) => void;
  setAuto: (a: AutoCfg) => void;
  restore: (d: BackupFile, mode: RestoreMode) => Promise<{ added: number; skipped: number }>;
  undoRestore: () => Promise<number>;
}

export function useStore(): Store {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [acts, setActs] = useState<Activity[]>([]);
  const [rest, setRest] = useState<string[]>([]);
  const [custom, setCustomState] = useState<ActivityType[]>([]);
  const [goal, setGoalState] = useState(DEFAULT_GOAL);
  const [theme, setThemeState] = useState<Theme>('dark');
  const [auto, setAutoState] = useState<AutoCfg>(AUTO0);
  const [hasUndo, setHasUndo] = useState(false);

  useEffect(() => {
    Promise.all([
      getAllActs<Activity>(), getMeta<string[]>('rest', []), getMeta<ActivityType[]>('custom', []), getMeta('goal', DEFAULT_GOAL),
      getMeta<Theme>('theme', 'dark'), getMeta<AutoCfg>('auto', AUTO0), getMeta<BackupFile | null>('undo', null),
    ]).then((r) => {
      setActs(r[0]); setRest(r[1]); setCustomState(r[2]); setGoalState(r[3]); setThemeState(r[4]); setAutoState(r[5]); setHasUndo(!!r[6]);
      setReady(true);
    }).catch(() => {
      setError('Pamięć przeglądarki jest niedostępna – dane nie zostaną zapisane po zamknięciu aplikacji.');
      setReady(true);
    });
  }, []);

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);

  const data: AppData = { acts, rest, custom, goal, theme, auto };

  const meta = useCallback(<T,>(k: string, v: T, set: (v: T) => void) => {
    set(v);
    setMeta(k, v).catch(() => setError('Nie udało się zapisać ustawień.'));
  }, []);

  const saveActivity = useCallback((a: Activity) => {
    setActs((x) => x.filter((y) => y.id !== a.id).concat(a));
    putAct(a).catch(() => setError('Nie udało się zapisać aktywności.'));
  }, []);

  const removeActivity = useCallback((id: string) => {
    setActs((x) => x.filter((y) => y.id !== id));
    deleteAct(id).catch(() => setError('Nie udało się usunąć aktywności.'));
  }, []);

  const setCustom = useCallback((c: ActivityType[]) => meta('custom', c, setCustomState), [meta]);

  const submitForm = useCallback((f: FormState) => {
    let type = f.type;
    if (type === 'custom') {
      type = 'c' + uid();
      setCustom(custom.concat({ id: type, n: f.cn.trim(), i: f.ci || '➕', c: '#94a3b8' }));
    }
    saveActivity(formToActivity(f, f.id || uid(), type));
    return f.date;
  }, [custom, saveActivity, setCustom]);

  const copyFromPreviousDay = useCallback((date: string) => {
    const p = new Date(pk(date));
    p.setDate(p.getDate() - 1);
    const prev = kd(p);
    acts.filter((a) => a.date === prev).forEach((a) => saveActivity({ ...a, id: uid(), date }));
  }, [acts, saveActivity]);

  const toggleRest = useCallback((date: string) => {
    meta('rest', rest.includes(date) ? rest.filter((x) => x !== date) : rest.concat(date), setRest);
  }, [rest, meta]);

  const applyAll = (d: AppData) => {
    setActs(d.acts); setRest(d.rest); setCustomState(d.custom); setGoalState(d.goal); setThemeState(d.theme); setAutoState(d.auto || AUTO0);
  };

  const restore = useCallback(async (d: BackupFile, mode: RestoreMode) => {
    await saveUndo(data);
    const p = planRestore(data, d, mode);
    await applyPlan(p, mode);
    if (mode === 'all') applyAll(d);
    else {
      setActs((x) => x.concat(p.acts));
      if (p.meta.rest) setRest(p.meta.rest);
      if (p.meta.custom) setCustomState(p.meta.custom);
    }
    setHasUndo(true);
    return { added: p.added, skipped: p.skipped };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acts, rest, custom, goal, theme, auto]);

  const undoRestore = useCallback(async () => {
    const u = await loadUndo();
    const r = parseBackup(JSON.stringify(u));
    if ('err' in r) throw new Error(r.err);
    const before = makeBackup(data);
    await applyPlan(planRestore(data, r.data, 'all'), 'all');
    applyAll(r.data);
    await setMeta('undo', before);
    return r.data.acts.length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acts, rest, custom, goal, theme, auto]);

  return {
    ready, error, data, hasUndo, saveActivity, removeActivity, submitForm, copyFromPreviousDay, toggleRest,
    setCustom, setGoal: (g) => meta('goal', g, setGoalState), setTheme: (t) => meta('theme', t, setThemeState), setAuto: (a) => meta('auto', a, setAutoState),
    restore, undoRestore,
  };
}
