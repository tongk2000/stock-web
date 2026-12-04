/**
 * Sparkline
 *
 * 지수 장중 추이를 그리는 작은 SVG 선 그래프입니다. 가로축은 정규장(09:00~15:30)
 * 전체라 장중에는 선이 왼쪽부터 자라고, 전일 종가에 점선 기준선을 긋습니다.
 * 색은 부모의 글자색(`currentColor`)을 따르니 `text-up`·`text-down`으로 정합니다.
 */

import type { IntradayPoint } from '@/lib/market-index';

const OPEN_MIN = 9 * 60;
const SESSION_MIN = 390; // 09:00 ~ 15:30
const W = 100;
const H = 40;
const PAD = 2;

function minutesOf(t: string): number {
  return Number(t.slice(0, 2)) * 60 + Number(t.slice(2, 4));
}

export default function Sparkline({
  points,
  baseline,
  className,
}: {
  points: IntradayPoint[];
  /** 전일 종가. 있으면 점선으로 긋고 세로 범위에 넣는다 */
  baseline?: number | null;
  className?: string;
}) {
  if (points.length < 2) {
    return <div className={className} aria-hidden />;
  }

  const values = points.map((p) => p.v);
  if (baseline != null) values.push(baseline);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const x = (t: string) =>
    Math.min(1, Math.max(0, (minutesOf(t) - OPEN_MIN) / SESSION_MIN)) * W;
  const y = (v: number) => PAD + (1 - (v - min) / span) * (H - PAD * 2);

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.t).toFixed(2)},${y(p.v).toFixed(2)}`).join(' ');
  const lastX = x(points[points.length - 1].t).toFixed(2);
  const firstX = x(points[0].t).toFixed(2);
  const area = `${line} L${lastX},${H} L${firstX},${H} Z`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className={className}
      aria-hidden
    >
      <path d={area} fill="currentColor" opacity={0.08} />
      {baseline != null && (
        <line
          x1={0}
          x2={W}
          y1={y(baseline)}
          y2={y(baseline)}
          stroke="var(--muted-foreground)"
          strokeWidth={1}
          strokeDasharray="2 2"
          opacity={0.5}
          vectorEffect="non-scaling-stroke"
        />
      )}
      <path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
