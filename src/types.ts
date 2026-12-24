export interface ActivityType {
  id: string;
  /** nazwa */
  n: string;
  /** ikona (emoji) */
  i: string;
  /** kolor (hex) */
  c: string;
}

export interface Activity {
  id: string;
  /** RRRR-MM-DD */
  date: string;
  type: string;
  start?: string;
  h?: string | number;
  m?: string | number;
  place?: string;
  dist?: string | number;
  kcal?: string | number;
  steps?: string | number;
  floors?: string | number;
  pace?: string;
  note?: string;
}

/** Wartości formularza (pola tekstowe). */
export interface FormState {
  id: string | null;
  type: string;
  date: string;
  start: string;
  h: string;
  m: string;
  place: string;
  dist: string;
  kcal: string;
  steps: string;
  floors: string;
  pace: string;
  note: string;
  /** nazwa własnej aktywności (tylko gdy type === 'custom') */
  cn: string;
  /** ikona własnej aktywności */
  ci: string;
}

export type AutoFreq = 'off' | 'daily' | 'weekly' | 'monthly';
export interface AutoCfg {
  f: AutoFreq;
  last: string | null;
}
export type Theme = 'dark' | 'light';
export type Tab = 'cal' | 'hist' | 'stat' | 'exp';

/** Wszystkie dane użytkownika zapisywane w kopii zapasowej. */
export interface AppData {
  acts: Activity[];
  rest: string[];
  custom: ActivityType[];
  goal: number;
  theme: Theme;
  auto: AutoCfg;
}

export interface BackupFile extends AppData {
  app: 'MyActivity';
  schema: number;
  createdAt: string | null;
}

export interface Stats {
  tot: number;
  cnt: Record<string, number>;
  tm: Record<string, number>;
  top: string | undefined;
  lg: Activity | null;
  days: number;
  dist: number;
  kcal: number;
  steps: number;
  floors: number;
  n: number;
}
