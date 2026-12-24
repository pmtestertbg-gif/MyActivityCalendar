import appLogoUrl from '../assets/app-logo.webp';
import pmLogoUrl from '../assets/pm-logo.webp';
import { DAY_SHORT, MONTHS } from '../constants';
import type { Activity, ActivityType } from '../types';
import { fmt, key, mins, monthsIn, pad, pk, stats, typeOf } from '../utils';

const FA = 'Manrope,"Segoe UI",system-ui,"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
type Ctx = CanvasRenderingContext2D;

const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const i = new Image();
  i.onload = () => res(i);
  i.onerror = rej;
  i.src = src;
});
const fitText = (c: Ctx, t: unknown, w: number) => {
  let s = String(t == null ? '' : t).replace(/\s+/g, ' ');
  if (c.measureText(s).width <= w) return s;
  while (s.length > 1 && c.measureText(s + '…').width > w) s = s.slice(0, -1);
  return s + '…';
};
const rrect = (c: Ctx, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
};
/** Wysokość jednego miesiąca w pikselach przy podanej szerokości. */
export const monthHeight = (w: number, y: number, m: number) => {
  const off = (new Date(y, m, 1).getDay() + 6) % 7;
  const dim = new Date(y, m + 1, 0).getDate();
  const weeks = Math.ceil((off + dim) / 7);
  const cw = (w - 48) / 7;
  return 86 + weeks * (Math.round(cw * 0.8) + 8);
};

interface MonthOpts { y: number; m: number; acts: Activity[]; rest: string[]; types: ActivityType[]; light: boolean }

function drawMonth(c: Ctx, x: number, y: number, w: number, o: MonthOpts): number {
  const L = o.light;
  const tx = L ? '#152033' : '#e8eef7', mu = L ? '#5b6b82' : '#8da0b8', cellBg = L ? '#f1f5f9' : '#16202e';
  const mine = o.acts.filter((a) => a.date.startsWith(`${o.y}-${pad(o.m + 1)}`));
  const tot = mine.reduce((s, a) => s + mins(a), 0);
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.font = '800 38px ' + FA;
  const g = c.createLinearGradient(x, 0, x + 420, 0);
  g.addColorStop(0, '#38bdf8'); g.addColorStop(0.5, '#a78bfa'); g.addColorStop(1, '#fb923c');
  c.fillStyle = g; c.fillText(`${MONTHS[o.m]} ${o.y}`, x, y + 36);
  c.textAlign = 'right'; c.font = '600 20px ' + FA; c.fillStyle = mu; c.fillText(`treningi: ${mine.length} · ${fmt(tot)}`, x + w, y + 34);
  y += 56;
  const gap = 8, cw = (w - 6 * gap) / 7, ch = Math.round(cw * 0.8);
  c.textAlign = 'center'; c.font = '800 18px ' + FA;
  DAY_SHORT.forEach((d, i) => { c.fillStyle = i === 5 ? '#fb923c' : i === 6 ? '#f472b6' : '#38bdf8'; c.fillText(d, x + i * (cw + gap) + cw / 2, y + 20); });
  y += 30;
  const off = (new Date(o.y, o.m, 1).getDay() + 6) % 7, dim = new Date(o.y, o.m + 1, 0).getDate();
  for (let d = 1; d <= dim; d++) {
    const idx = off + d - 1, col = idx % 7, row = Math.floor(idx / 7), cx = x + col * (cw + gap), cy = y + row * (ch + gap), k = key(o.y, o.m, d);
    const l = mine.filter((a) => a.date === k).sort((a, b) => (a.start || '99').localeCompare(b.start || '99'));
    const ts = l.map((a) => typeOf(o.types, a.type)), cs = ts.map((t) => t.c);
    rrect(c, cx, cy, cw, ch, 14);
    if (cs.length) {
      const gr = c.createLinearGradient(cx, cy, cx + cw, cy + ch);
      gr.addColorStop(0, cs[0] + '77'); gr.addColorStop(1, (cs[1] || cs[0]) + '33'); c.fillStyle = gr;
    } else c.fillStyle = cellBg;
    c.fill(); c.lineWidth = 2; c.strokeStyle = cs.length ? cs[0] : (L ? '#d3dce8' : '#2a394e'); c.stroke();
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = '800 20px ' + FA;
    c.fillStyle = col === 5 ? '#fb923c' : col === 6 ? '#f472b6' : tx; c.fillText(String(d), cx + 10, cy + 26);
    const r = 14, show = l.length > 6 ? 5 : l.length;
    for (let i = 0; i < show; i++) {
      const ix = cx + 10 + r + (i % 3) * (2 * r + 6), iy = cy + 52 + r + Math.floor(i / 3) * (2 * r + 6);
      c.beginPath(); c.arc(ix, iy, r, 0, 7); c.fillStyle = ts[i].c + 'dd'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '16px ' + FA; c.fillStyle = '#000'; c.fillText(ts[i].i, ix, iy + 1);
    }
    if (l.length > 6) {
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 16px ' + FA; c.fillStyle = tx;
      c.fillText('+' + (l.length - 5), cx + 10 + r + 2 * (2 * r + 6), cy + 52 + r + (2 * r + 6));
    }
    if (!l.length && o.rest.includes(k)) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '26px ' + FA; c.fillText('😴', cx + cw / 2, cy + ch / 2 + 10); }
  }
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  return monthHeight(w, o.y, o.m);
}

export interface ExportInput { from: string; to: string; L: Activity[]; rest: string[]; types: ActivityType[] }

export async function buildPng(o: ExportInput): Promise<Blob> {
  await document.fonts.ready;
  const mo = monthsIn(o.from, o.to);
  if (mo.length > 12) throw new Error('Maksymalnie 12 miesięcy w jednym obrazie – zawęź zakres dat.');
  const W = 1200, P = 40, HD = 150, FT = 90;
  const logo = await loadImg(pmLogoUrl).catch(() => null);
  const hs = mo.map((m) => monthHeight(W - 2 * P, m.y, m.m) + 34);
  const H = HD + hs.reduce((a, b) => a + b, 0) + FT;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#0e1520'; c.fillRect(0, 0, W, H);
  let g = c.createRadialGradient(0, 0, 0, 0, 0, 800); g.addColorStop(0, 'rgba(56,189,248,.28)'); g.addColorStop(1, 'rgba(56,189,248,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  g = c.createRadialGradient(W, 0, 0, W, 0, 800); g.addColorStop(0, 'rgba(251,146,60,.26)'); g.addColorStop(1, 'rgba(251,146,60,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const al = await loadImg(appLogoUrl).catch(() => null);
  if (al) c.drawImage(al, P - 6, 6, 138, 138);
  else { c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.font = '800 44px ' + FA; c.fillStyle = '#38bdf8'; c.fillText('MyActivity Calendar', P, 70); }
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.font = '700 28px ' + FA;
  g = c.createLinearGradient(P + 150, 0, P + 650, 0); g.addColorStop(0, '#38bdf8'); g.addColorStop(1, '#fb923c'); c.fillStyle = g;
  c.fillText('Mój Kalendarz Aktywności', P + 150, 64);
  c.font = '600 22px ' + FA; c.fillStyle = '#8da0b8';
  const f = (s: string) => pk(s).toLocaleDateString('pl-PL');
  c.fillText(`Okres: ${f(o.from)} – ${f(o.to)}`, P + 150, 102);
  if (logo) {
    const lw = 165, lh = 110;
    c.save(); rrect(c, W - P - lw, 20, lw, lh, 16); c.clip(); c.drawImage(logo, W - P - lw, 20, lw, lh); c.restore();
    rrect(c, W - P - lw, 20, lw, lh, 16); c.lineWidth = 2; c.strokeStyle = '#38bdf8'; c.stroke();
  }
  let y = HD;
  mo.forEach((m, i) => { drawMonth(c, P, y, W - 2 * P, { y: m.y, m: m.m, acts: o.L, rest: o.rest, types: o.types, light: false }); y += hs[i]; });
  c.textAlign = 'center'; c.font = '600 20px ' + FA; c.fillStyle = '#8da0b8';
  c.fillText('MyActivity Calendar · stworzone przez PM Miker Studio', W / 2, H - 34);
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('Nie udało się utworzyć obrazu (zbyt duży rozmiar).'))), 'image/png'));
}

export async function buildPdf(o: ExportInput & { cal: boolean }): Promise<Blob> {
  await document.fonts.ready;
  const { jsPDF } = await import('jspdf');
  const W = 1240, H = 1754, M = 60;
  const pages: HTMLCanvasElement[] = [];
  let c!: Ctx; let y = 0;
  const logo = await loadImg(pmLogoUrl).catch(() => null);
  const np = () => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; c = cv.getContext('2d')!;
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; pages.push(cv); y = M;
  };
  const need = (h: number) => { if (y + h > H - M - 30) np(); };
  const S = stats(o.L);
  const tpf = (id: string) => typeOf(o.types, id);
  np();
  const al = await loadImg(appLogoUrl).catch(() => null);
  if (al) c.drawImage(al, M - 8, y - 8, 150, 150);
  const hx = al ? M + 150 : M;
  c.font = '800 52px ' + FA;
  const g = c.createLinearGradient(hx, 0, hx + 520, 0); g.addColorStop(0, '#0284c7'); g.addColorStop(0.5, '#7c3aed'); g.addColorStop(1, '#ea580c');
  c.fillStyle = g; c.fillText('Raport aktywności', hx, y + 50);
  c.font = '600 24px ' + FA; c.fillStyle = '#5b6b82';
  const f = (s: string) => pk(s).toLocaleDateString('pl-PL');
  c.fillText(`Okres: ${f(o.from)} – ${f(o.to)}`, hx, y + 92);
  c.fillText('Wygenerowano: ' + new Date().toLocaleDateString('pl-PL'), hx, y + 124);
  if (logo) { const lw = 180, lh = 120; c.save(); rrect(c, W - M - lw, y, lw, lh, 16); c.clip(); c.drawImage(logo, W - M - lw, y, lw, lh); c.restore(); }
  y += 160;
  const cards: Array<[string, string, string]> = [
    ['Treningi', String(S.n), '#0284c7'], ['Dni aktywne', String(S.days), '#ea580c'], ['Łączny czas', fmt(S.tot), '#7c3aed'], ['Dystans', S.dist + ' km', '#059669'],
    ['Kalorie', S.kcal ? S.kcal + ' kcal' : 'brak danych', '#db2777'], ['Kroki', S.steps ? String(S.steps) : 'brak danych', '#0284c7'],
    ['Najdłuższy', S.lg ? fmt(mins(S.lg)) : '—', '#ea580c'], ['Najczęstsza', S.top ? `${tpf(S.top).n} (${S.cnt[S.top]}×)` : '—', '#7c3aed'],
  ];
  const cw = (W - 2 * M - 48) / 4;
  cards.forEach((k, i) => {
    const cx = M + (i % 4) * (cw + 16), cy = y + Math.floor(i / 4) * 106;
    rrect(c, cx, cy, cw, 92, 14); c.fillStyle = '#f1f5f9'; c.fill(); rrect(c, cx, cy, cw, 8, 4); c.fillStyle = k[2]; c.fill();
    c.textAlign = 'left'; c.font = '600 18px ' + FA; c.fillStyle = '#5b6b82'; c.fillText(k[0], cx + 14, cy + 36);
    c.font = '800 24px ' + FA; c.fillStyle = '#152033'; c.fillText(fitText(c, k[1], cw - 28), cx + 14, cy + 72);
  });
  y += 226;
  c.font = '800 28px ' + FA; c.fillStyle = '#152033'; c.fillText('Podział według rodzaju', M, y); y += 24;
  const keys = Object.keys(S.tm).sort((a, b) => S.tm[b] - S.tm[a]);
  const mx = Math.max(1, ...keys.map((k) => S.tm[k]));
  keys.forEach((k) => {
    need(40); const t = tpf(k);
    c.font = '20px ' + FA; c.fillStyle = '#152033'; c.fillText(fitText(c, `${t.i} ${t.n}`, 300), M, y + 26);
    const bw = (W - 2 * M - 300 - 210) * S.tm[k] / mx;
    rrect(c, M + 310, y + 8, Math.max(bw, 6), 24, 8); c.fillStyle = t.c; c.fill();
    c.fillStyle = '#5b6b82'; c.font = '600 18px ' + FA; c.fillText(`${fmt(S.tm[k])} · ${S.cnt[k]}×`, M + 320 + bw, y + 27); y += 40;
  });
  y += 20;
  if (o.cal) {
    monthsIn(o.from, o.to).forEach((m) => {
      const h = monthHeight(W - 2 * M, m.y, m.m); need(h + 10);
      drawMonth(c, M, y, W - 2 * M, { y: m.y, m: m.m, acts: o.L, rest: o.rest, types: o.types, light: true }); y += h + 30;
    });
  }
  const cols: Array<[string, number]> = [['Data', 120], ['Rodzaj', 230], ['Czas', 110], ['Miejsce', 220], ['Dystans', 90], ['Kcal', 80], ['Notatka', 270]];
  const head = () => {
    c.font = '800 28px ' + FA; c.fillStyle = '#152033'; c.fillText('Tabela treningów', M, y + 10); y += 30;
    rrect(c, M, y, W - 2 * M, 40, 8); c.fillStyle = '#152033'; c.fill();
    let x = M + 10; c.font = '800 18px ' + FA; c.fillStyle = '#fff'; cols.forEach((k) => { c.fillText(k[0], x, y + 27); x += k[1]; }); y += 44;
  };
  need(140); head();
  o.L.forEach((a, i) => {
    if (y + 40 > H - M - 30) { np(); head(); }
    const t = tpf(a.type);
    if (i % 2 === 0) { c.fillStyle = '#f1f5f9'; c.fillRect(M, y, W - 2 * M, 38); }
    const v = [pk(a.date).toLocaleDateString('pl-PL'), `${t.i} ${t.n}`, fmt(mins(a)), a.place || '', a.dist ? a.dist + ' km' : '', a.kcal || '', a.note || ''];
    let x = M + 10; c.font = '18px ' + FA; c.fillStyle = '#152033';
    v.forEach((s, j) => { c.fillText(fitText(c, s, cols[j][1] - 14), x, y + 26); x += cols[j][1]; });
    y += 38;
  });
  pages.forEach((cv, i) => {
    const k = cv.getContext('2d')!;
    k.textBaseline = 'alphabetic'; k.font = '600 16px ' + FA; k.fillStyle = '#8da0b8'; k.textAlign = 'left';
    k.fillText('MyActivity Calendar · PM Miker Studio', M, H - 30);
    k.textAlign = 'right'; k.fillText(`Strona ${i + 1} / ${pages.length}`, W - M, H - 30);
  });
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  pages.forEach((cv, i) => { if (i) doc.addPage(); doc.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297); });
  return doc.output('blob');
}
