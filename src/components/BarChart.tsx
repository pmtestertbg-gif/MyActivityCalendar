import { fmt } from '../utils';

export interface Bar { l: string; s: string; v: number; c?: string }

export function BarChart({ data, label }: { data: Bar[]; label: string }) {
  const n = data.length, W = 600, H = 120;
  const mx = Math.max(1, ...data.map((d) => d.v));
  const bw = W / Math.max(n, 1);
  return (
    <svg viewBox={`0 0 ${W} ${H + 20}`} role="img" aria-label={label}>
      {data.map((d, i) => {
        const bh = (d.v / mx) * H;
        return (
          <g key={i}>
            <title>{`${d.l}: ${fmt(d.v)}`}</title>
            <rect x={i * bw + bw * 0.12} y={H - bh} width={bw * 0.76} height={bh} rx={Math.min(4, bw / 4)} fill={d.c || 'var(--ac)'} />
            {(n <= 16 || i % Math.ceil(n / 12) === 0) && (
              <text x={i * bw + bw / 2} y={H + 15} textAnchor="middle" fontSize={11} fill="var(--mu)">{d.s}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
