// 캔들 차트 크로스헤어 처리: 종가에 가로선 고정, 서브 패널 legend 갱신, 플로팅 툴팁 또는 상단 인포바, 캔들 클릭 → 날짜 콜백.
// 콜백 안에서 최신 prop(메모, onDateClick, 툴팁 on/off)은 ref로 읽는다(차트를 다시 만들지 않으려고).

import type {
  IChartApi,
  ISeriesApi,
  CandlestickData,
  LineData,
  Time,
} from 'lightweight-charts';
import type { RefObject } from 'react';
import type { Candle } from '@/types/stock';
import type { ShortSalePoint, CreditPoint } from '@/lib/short-credit';
import {
  fmt, fmtObv, shortLegend, creditLegend, rsiLegend,
  buildInfoBarHtml, buildTooltipHtml, type MaValue, type BbValues,
} from '@/lib/chart-format';
import { MA_SOLID, type OverlaySeries } from './chart-constants';
import type { PaneLegends } from './pane-legends';

export function lineVal(seriesData: Map<ISeriesApi<'Line'>, unknown>, s: ISeriesApi<'Line'>): number | null {
  return (seriesData.get(s) as LineData | undefined)?.value ?? null;
}

export interface CrosshairRefs {
  tooltipRef: RefObject<HTMLDivElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  showTooltipRef: RefObject<boolean>;
  hoveredDateRef: RefObject<string | null>;
  topInfoRef?: RefObject<HTMLDivElement | null>;
  overlayRef: RefObject<OverlaySeries>;
  memosRef: RefObject<Map<string, string>>;
  onDateClickRef: RefObject<((date: string) => void) | undefined>;
}

export interface CrosshairSeries {
  candleSeries: ISeriesApi<'Candlestick'>;
  rsiS: ISeriesApi<'Line'> | null;
  obvS: ISeriesApi<'Line'> | null;
}

/** 크로스헤어 이동·클릭을 구독한다. 구독은 chart.remove()로 함께 사라지므로 따로 풀지 않는다 */
export function subscribeCrosshair(
  chart: IChartApi,
  candles: Candle[],
  { candleSeries, rsiS, obvS }: CrosshairSeries,
  legends: PaneLegends,
  shortSales: ShortSalePoint[],
  credit: CreditPoint[],
  refs: CrosshairRefs,
): void {
  const {
    tooltipRef, containerRef, showTooltipRef, hoveredDateRef, topInfoRef,
    overlayRef, memosRef, onDateClickRef,
  } = refs;

  const candleMap = new Map(candles.map((c) => [c.date, c]));

  // 공매도·신용잔고: 점은 봉 날짜에 맞춰 넘어온다. 데이터 없는 날은 점이 없다(0으로 채우지 않음)
  const shortMap  = new Map(shortSales.map((p) => [p.time, p]));
  const creditMap = new Map(credit.map((p) => [p.time, p]));

  // 크로스헤어 오른쪽 · 종가 Y 위치에 플로팅 툴팁
  // setCrosshairPosition 호출이 다시 콜백을 트리거하지 않도록 재진입 방지
  let settingCrosshair = false;
  chart.subscribeCrosshairMove((param) => {
    if (settingCrosshair) return;
    const tooltip = tooltipRef.current, container = containerRef.current;
    if (!tooltip || !container) return;
    if (!param.point || !param.time || param.point.x < 0 || param.point.y < 0) {
      tooltip.style.display = 'none';
      // 툴팁 on 모드에서만 초기화 (툴팁 밖 터치로 메모가 뜨는 버그 방지)
      // 툴팁 off 모드에서는 유지 → 인포바가 마지막 캔들 정보를 보여주고 메모 버튼도 동작
      if (showTooltipRef.current) hoveredDateRef.current = null;
      return;
    }
    const candle = candleMap.get(param.time as string);
    const ohlc   = param.seriesData.get(candleSeries) as CandlestickData | undefined;
    if (!candle || !ohlc) {
      tooltip.style.display = 'none';
      if (showTooltipRef.current) hoveredDateRef.current = null;
      return;
    }

    // 크로스헤어가 정확히 가리키는 날짜를 기록 (클릭 시 이 값 사용)
    hoveredDateRef.current = candle.date;

    const closeY = candleSeries.priceToCoordinate(candle.close) ?? param.point.y;

    // 가로 크로스헤어를 종가에 고정하되, 이미 종가 위치라면 재설정하지 않음.
    // lightweight-charts가 crosshairMove를 다시 발행할 수 있어 무조건 호출하면 재귀 루프가 될 수 있다.
    if (Math.abs(param.point.y - closeY) > 0.5) {
      settingCrosshair = true;
      chart.setCrosshairPosition(candle.close, param.time as Time, candleSeries);
      settingCrosshair = false;
    }

    // ── 보조지표 패널 legend 업데이트 (항상 실행) ─────────────────────────────
    const sd = param.seriesData as Map<ISeriesApi<'Line'>, unknown>;
    if (legends.vol) {
      legends.vol.textContent = `거래량 ${fmt(candle.volume)}`;
    }
    if (rsiS && legends.rsi) {
      const v = lineVal(sd, rsiS);
      if (v !== null) {
        legends.rsi.innerHTML = rsiLegend(v);
      }
    }
    if (obvS && legends.obv) {
      const v = lineVal(sd, obvS);
      if (v !== null) legends.obv.textContent = `OBV ${fmtObv(v)}`;
    }
    if (legends.short)  legends.short.innerHTML  = shortLegend(shortMap.get(candle.date));
    if (legends.credit) legends.credit.innerHTML = creditLegend(creditMap.get(candle.date));

    // MA(기간 오름차순)·BB 값 — 인포바와 툴팁이 같이 쓴다
    const ma: MaValue[] = [...overlayRef.current.ma]
      .sort((a, b) => a.period - b.period)
      .map(({ period, s }) => ({ period, color: MA_SOLID[period], value: lineVal(sd, s) }));
    const { bbUpper, bbMid, bbLower } = overlayRef.current;
    const bb: BbValues = {
      upper: bbUpper ? lineVal(sd, bbUpper) : null,
      mid:   bbMid   ? lineVal(sd, bbMid)   : null,
      lower: bbLower ? lineVal(sd, bbLower) : null,
    };
    const memo = memosRef.current.get(candle.date);

    // tooltip이 꺼져 있으면 상단 인포바로 대체
    if (!showTooltipRef.current) {
      tooltip.style.display = 'none';
      const topInfo = topInfoRef?.current;
      if (topInfo) {
        topInfo.innerHTML = buildInfoBarHtml(candle, ma, bb, memo);
        topInfo.style.display = 'block';
      }
      return;
    }

    tooltip.innerHTML = buildTooltipHtml(candle, ma, bb, memo, !!onDateClickRef.current);
    tooltip.style.display = 'block';

    // ── 위치: 크로스헤어 오른쪽, 종가 Y ──────────────────────────────────────
    const cw = container.clientWidth;
    const tw = tooltip.offsetWidth  || 150;
    const th = tooltip.offsetHeight || 100;
    const OFFSET = 12;
    const left = param.point.x + OFFSET + tw > cw
      ? param.point.x - OFFSET - tw
      : param.point.x + OFFSET;
    const top = Math.max(4, Math.min(container.clientHeight - th - 4, closeY - th / 2));

    tooltip.style.left = `${Math.max(4, left)}px`;
    tooltip.style.top  = `${top}px`;
  });

  // 캔들 클릭 → 날짜 콜백
  // 모바일 탭 좌표 오차 방지: param.time 대신 crosshairMove에서 기록한 날짜 사용
  chart.subscribeClick(() => {
    const date = hoveredDateRef.current;
    if (!date || !onDateClickRef.current) return;
    onDateClickRef.current(date);
  });
}
