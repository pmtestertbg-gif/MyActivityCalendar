import type { ActivityType, AutoCfg } from './types';

export const BUILTIN_TYPES: ActivityType[] = [
  { id: 'swim', n: 'Pływanie – basen', i: '🏊', c: '#38bdf8' },
  { id: 'tread', n: 'Bieżnia mechaniczna', i: '🏃', c: '#fb923c' },
  { id: 'stair', n: 'Schody – Stairmaster', i: '🪜', c: '#a78bfa' },
  { id: 'march', n: 'Marsz', i: '🚶', c: '#34d399' },
  { id: 'walk', n: 'Chodzenie', i: '🚶‍♂️', c: '#4ade80' },
  { id: 'bike', n: 'Jazda na rowerze', i: '🚴', c: '#facc15' },
  { id: 'mtb', n: 'Rower terenowy', i: '🚵', c: '#f97316' },
  { id: 'gym', n: 'Siłownia', i: '🏋️', c: '#f43f5e' },
  { id: 'hike', n: 'Wędrówki górskie', i: '🥾', c: '#b08968' },
  { id: 'str', n: 'Rozciąganie', i: '🧘', c: '#e879f9' },
  { id: 'run', n: 'Bieganie', i: '🏃‍♂️', c: '#ef4444' },
];

export const CUSTOM_PLACEHOLDER: ActivityType = { id: 'custom', n: 'Inna aktywność', i: '➕', c: '#94a3b8' };
export const UNKNOWN_TYPE: ActivityType = { id: '?', n: 'Usunięta', i: '❔', c: '#888' };

export const MONTHS = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
export const DAY_SHORT = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
export const DAY_LONG = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'];

/** Szybkie dodawanie: [id rodzaju | 'custom', etykieta] */
export const QUICK_ADD: Array<[string, string]> = [
  ['swim', 'Pływanie'], ['bike', 'Rower'], ['march', 'Marsz'], ['run', 'Bieganie'], ['gym', 'Siłownia'], ['stair', 'Schody'], ['custom', 'Inne'],
];

export const RANGE_DAYS: Record<string, number> = { week: 7, month: 30, '3m': 91, '6m': 182, year: 365 };

export const SCHEMA = 2;
export const AUTO0: AutoCfg = { f: 'off', last: null };
export const DEFAULT_GOAL = 1200;
