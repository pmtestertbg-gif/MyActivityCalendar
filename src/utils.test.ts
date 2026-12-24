import { describe, expect, it } from 'vitest';
import { daysInMonth, fmt, kd, key, mins, monthGrid, monthsIn, pk, stats, sumBy, weekStart } from './utils';
import type { Activity } from './types';

describe('daty', () => {
  it('key/kd/pk są zgodne w obie strony', () => {
    expect(key(2026, 11, 1)).toBe('2026-12-01');
    expect(kd(pk('2028-02-29'))).toBe('2028-02-29');
    expect(pk('2026-12-24').getDate()).toBe(24);
  });
  it('liczba dni w miesiącu, także lutego w latach przestępnych', () => {
    expect(daysInMonth(2026, 11)).toBe(31);
    expect(daysInMonth(2027, 1)).toBe(28);
    expect(daysInMonth(2028, 1)).toBe(29);
    expect(daysInMonth(2100, 1)).toBe(28);
  });
  it('grudzień 2026 zaczyna się we wtorek (tydzień od poniedziałku)', () => {
    const g = monthGrid(2026, 11);
    expect(g[0].getMonth()).toBe(10); // 30 listopada
    expect(kd(g[1])).toBe('2026-12-01');
    expect(g.length % 7).toBe(0);
    expect(g.filter((d) => d.getMonth() === 11)).toHaveLength(31);
  });
  it('luty 2027 (poniedziałek 1.02) mieści się w 4 tygodniach', () => {
    const g = monthGrid(2027, 1);
    expect(kd(g[0])).toBe('2027-02-01');
    expect(g).toHaveLength(28);
  });
  it('początek tygodnia to poniedziałek', () => {
    expect(weekStart(pk('2026-12-13'))).toBe('2026-12-07'); // niedziela
    expect(weekStart(pk('2026-12-07'))).toBe('2026-12-07');
    expect(weekStart(pk('2027-01-01'))).toBe('2026-12-28'); // przełom roku
  });
  it('monthsIn obejmuje przełom roku', () => {
    expect(monthsIn('2026-11-15', '2027-02-01')).toEqual([{ y: 2026, m: 10 }, { y: 2026, m: 11 }, { y: 2027, m: 0 }, { y: 2027, m: 1 }]);
    expect(monthsIn('2026-12-01', '2026-12-31')).toHaveLength(1);
  });
});

describe('czas i statystyki', () => {
  const A = (p: Partial<Activity>): Activity => ({ id: Math.random().toString(), date: '2026-12-01', type: 'swim', ...p });
  it('mins i fmt', () => {
    expect(mins({ h: '1', m: '30' })).toBe(90);
    expect(mins({ h: '', m: 45 })).toBe(45);
    expect(mins({})).toBe(0);
    expect(fmt(45)).toBe('45 min');
    expect(fmt(135)).toBe('2 h 15 min');
  });
  it('stats liczy sumy i najczęstszy rodzaj', () => {
    const L = [A({ m: 45, dist: '1.5', kcal: '400' }), A({ date: '2026-12-02', type: 'march', m: 35, dist: 3.2 }), A({ date: '2026-12-02', type: 'march', h: 1, m: 0, steps: 4500 })];
    const S = stats(L);
    expect(S.n).toBe(3);
    expect(S.tot).toBe(140);
    expect(S.days).toBe(2);
    expect(S.top).toBe('march');
    expect(S.dist).toBe(4.7);
    expect(S.kcal).toBe(400);
    expect(S.steps).toBe(4500);
    expect(S.lg && mins(S.lg)).toBe(60);
  });
  it('stats dla pustej listy', () => {
    const S = stats([]);
    expect(S.n).toBe(0);
    expect(S.lg).toBeNull();
    expect(S.top).toBeUndefined();
  });
  it('sumBy grupuje minuty', () => {
    const r = sumBy([A({ m: 10 }), A({ m: 20 }), A({ date: '2026-12-03', m: 5 })], (a) => a.date);
    expect(r).toEqual({ '2026-12-01': 30, '2026-12-03': 5 });
  });
});
