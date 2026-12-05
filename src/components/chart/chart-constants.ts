// 캔들 차트의 색·패널 상수와 공용 타입(이평선 색, 테마 색, 서브 패널 localStorage 키, 오버레이 시리즈 묶음).

import type { ISeriesApi } from 'lightweight-charts';

export const MA_COLORS: Record<number, string> = {
  5:   'rgba(217,119,  6, 0.75)',
  20:  'rgba( 37, 99,235, 0.75)',
  60:  'rgba(220, 38, 38, 0.75)',
  120: 'rgba( 22,163, 74, 0.75)',
};
export const MA_SOLID: Record<number, string> = {
  5: '#d97706', 20: '#2563eb', 60: '#dc2626', 120: '#16a34a',
};

// 글자·격자·테두리는 globals.css 토큰(--muted-foreground, --muted, --border)을 카드 면(흰색 / 다크 --card)에 얹은 색에 맞춘다
export const CHART_COLORS = {
  dark:  { text: '#999fa7', grid: '#1f2226', border: '#2b2e33', volUp: '#ef4444', volDown: '#3b82f6' },
  light: { text: '#60676f', grid: '#f0f2f4', border: '#e1e4e8', volUp: '#ef4444', volDown: '#3b82f6' },
};
export type ChartTheme = typeof CHART_COLORS.dark;

export const DEFAULT_SUB_H = 100; // 서브 패널 기본 높이

// 서브 패널별 독립 키 — 추가/제거 시 다른 패널 높이에 영향 없음
// 가격 패널 높이는 저장하지 않음 (항상 PANE_AREA - subTotal 로 계산)
// 서브 패널은 이 객체의 키 순서대로 위에서 아래로 쌓인다
export const PANE_KEYS = {
  vol: 'pane-h-vol',
  rsi: 'pane-h-rsi',
  obv: 'pane-h-obv',
  short: 'pane-h-short',
  credit: 'pane-h-credit',
} as const;
export type SubPane = keyof typeof PANE_KEYS;
export const SUB_PANES = Object.keys(PANE_KEYS) as SubPane[];

/** MA·BB 오버레이 시리즈 묶음(CandleChart의 overlayRef가 담는다) */
export interface OverlaySeries {
  ma:      { period: number; s: ISeriesApi<'Line'> }[];
  bbUpper: ISeriesApi<'Line'> | null;
  bbMid:   ISeriesApi<'Line'> | null;
  bbLower: ISeriesApi<'Line'> | null;
}
