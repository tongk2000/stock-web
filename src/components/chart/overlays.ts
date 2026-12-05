// 캔들 차트 가격 패널의 MA·BB 오버레이 시리즈를 지우고 다시 붙인다(차트를 다시 만들지 않는다).

import { LineSeries, type IChartApi, type Time } from 'lightweight-charts';
import type { RefObject } from 'react';
import type { Candle } from '@/types/stock';
import { calcMA, calcBB } from '@/lib/indicators';
import { MA_COLORS, type OverlaySeries } from './chart-constants';

export function replaceOverlays(
  chart: IChartApi,
  overlayRef: RefObject<OverlaySeries>,
  candles: Candle[],
  ma: number[],
  bb: boolean,
): void {
  // 기존 오버레이 제거
  for (const { s } of overlayRef.current.ma) chart.removeSeries(s);
  if (overlayRef.current.bbUpper) chart.removeSeries(overlayRef.current.bbUpper);
  if (overlayRef.current.bbMid)   chart.removeSeries(overlayRef.current.bbMid);
  if (overlayRef.current.bbLower) chart.removeSeries(overlayRef.current.bbLower);
  overlayRef.current = { ma: [], bbUpper: null, bbMid: null, bbLower: null };

  // 이평선 추가 (긴 기간 먼저 → 단기선이 위에 렌더)
  const newMa: typeof overlayRef.current.ma = [];
  for (const period of [...ma].sort((a, b) => b - a)) {
    const s = chart.addSeries(LineSeries, {
      color: MA_COLORS[period] ?? 'rgba(148,163,184,0.6)',
      lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false,
    }, 0);
    s.setData(calcMA(candles, period).map((d) => ({ time: d.time as Time, value: d.value })));
    newMa.push({ period, s });
  }
  overlayRef.current.ma = newMa;

  // 볼린저밴드 추가
  if (bb) {
    const bbData = calcBB(candles);
    const addBB = (bbKey: 'upper' | 'middle' | 'lower', color: string, lineStyle: number) => {
      const s = chart.addSeries(LineSeries, {
        color, lineWidth: 1, lineStyle,
        priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false,
      }, 0);
      s.setData(bbData.map((d) => ({ time: d.time as Time, value: d[bbKey] })));
      return s;
    };
    overlayRef.current.bbUpper = addBB('upper',  'rgba(129,140,248,0.5)', 2);
    overlayRef.current.bbMid   = addBB('middle', 'rgba(99,102,241,0.45)', 1);
    overlayRef.current.bbLower = addBB('lower',  'rgba(129,140,248,0.5)', 2);
  }
}
