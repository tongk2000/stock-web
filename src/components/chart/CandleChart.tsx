/**
 * CandleChart
 *
 * TradingView Lightweight Charts를 래핑한 캔들스틱 차트 컴포넌트입니다.
 *
 * 구조:
 *   - Effect 1: 차트 인스턴스 생성 · 캔들/거래량/RSI/OBV/공매도/신용잔고 시리즈 세팅
 *               패널 수나 테마가 바뀔 때만 재생성됨
 *   - Effect 2: MA·BB 오버레이만 교체 (차트 재생성 없이 시리즈만 swap)
 *
 * 패널 높이:
 *   각 서브 패널(거래량/RSI/OBV/공매도/신용잔고) 높이를 localStorage에 독립 저장하여
 *   지표를 추가/제거해도 다른 패널 높이에 영향을 주지 않습니다.
 *
 * 모바일:
 *   - 기본 패널 리사이즈 비활성화 → 500ms 롱프레스 드래그로 대체
 *   - 핀치 줌 제스처를 직접 처리 (사파리 기본 동작 차단)
 *
 * Props:
 *   - candles     : OHLCV 캔들 데이터 배열
 *   - indicators  : 표시할 보조지표 옵션 (MA/BB/RSI/OBV/거래량/공매도/신용잔고/툴팁)
 *   - shortSales  : 공매도 패널 점(봉 날짜에 맞춘 것, lib/short-credit.ts)
 *   - credit      : 신용잔고 패널 점(봉 날짜에 맞춘 것)
 *   - isDark      : 다크모드 여부 (차트 테마 색상 결정)
 *   - memos       : 날짜→메모 Map (툴팁에 메모 미리보기 표시)
 *   - onDateClick : 캔들 클릭 시 날짜 콜백 (메모 모달 열기용)
 *
 * 나눈 곳:
 *   - 상수·타입: chart-constants.ts / 패널 높이 저장: pane-heights.ts / 시리즈: chart-series.ts
 *   - 패널 legend: pane-legends.ts / 크로스헤어·툴팁: crosshair.ts / 터치·마우스 패널 드래그: pane-drag.ts
 *   - MA·BB 오버레이: overlays.ts / 콜백용 ref·인포바 effect: hooks/useCandleChartRefs.ts
 *   - 문구·HTML·높이 계산(순수): lib/chart-format.ts, lib/chart-layout.ts
 */

'use client';

import {
  createChart,
  CrosshairMode,
  IChartApi,
  ISeriesApi,
} from 'lightweight-charts';
import { useEffect, useRef, useMemo, type RefObject } from 'react';
import type { Candle } from '@/types/stock';
import type { ShortSalePoint, CreditPoint } from '@/lib/short-credit';
import { formatAxisPrice } from '@/lib/chart-format';
import { calcPaneLayout } from '@/lib/chart-layout';
import { useCandleChartRefs } from '@/hooks/useCandleChartRefs';
import {
  CHART_COLORS, DEFAULT_SUB_H, PANE_KEYS, SUB_PANES,
  type OverlaySeries, type SubPane,
} from './chart-constants';
import { loadPaneH, createSaveSubHeights } from './pane-heights';
import { addChartSeries } from './chart-series';
import { createPaneLegends } from './pane-legends';
import { subscribeCrosshair } from './crosshair';
import { attachPaneDrag } from './pane-drag';
import { replaceOverlays } from './overlays';

export interface IndicatorOptions {
  volume: boolean;
  ma: number[];
  bb: boolean;
  rsi: boolean;
  obv: boolean;
  /** 공매도 체결 비중 패널 */
  short: boolean;
  /** 신용잔고율 패널 */
  credit: boolean;
  tooltip: boolean;
}

interface Props {
  candles: Candle[];
  indicators: IndicatorOptions;
  isDark: boolean;
  memos?: Map<string, string>;
  onDateClick?: (date: string) => void;
  topInfoRef?: RefObject<HTMLDivElement | null>;
  shortSales?: ShortSalePoint[];
  credit?: CreditPoint[];
}

const NO_SHORT: ShortSalePoint[] = [];
const NO_CREDIT: CreditPoint[] = [];

export default function CandleChart({
  candles, indicators, isDark, memos, onDateClick, topInfoRef,
  shortSales = NO_SHORT, credit = NO_CREDIT,
}: Props) {
  const wrapperRef      = useRef<HTMLDivElement>(null);
  const containerRef    = useRef<HTMLDivElement>(null);
  // 툴팁 div, 콜백이 최신 prop을 읽는 ref들, 그 동기화 effect(memos / onDateClick / 툴팁 on·off / 인포바 메모 버튼)
  const { tooltipRef, showTooltipRef, memosRef, onDateClickRef, hoveredDateRef } =
    useCandleChartRefs(indicators.tooltip, memos, onDateClick, topInfoRef);

  // 차트 인스턴스 + 시리즈 ref (effect 간 공유)
  const chartRef        = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const overlayRef      = useRef<OverlaySeries>({ ma: [], bbUpper: null, bbMid: null, bbLower: null });
  // MA 배열을 stable 문자열로 변환 (effect dep용)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const maKey = useMemo(() => [...indicators.ma].sort((a, b) => a - b).join(','), [indicators.ma]);

  // ── Effect 1: 차트 구조 (패널 수 / 테마 / 데이터 변경 시만 재생성) ───────────
  // MA·BB 변경은 이 effect를 트리거하지 않음 → 높이 불변

  useEffect(() => {
    if (!containerRef.current || !wrapperRef.current || candles.length === 0) return;
    const wrapper = wrapperRef.current;

    const theme = isDark ? CHART_COLORS.dark : CHART_COLORS.light;

    const CHART_HEIGHT = containerRef.current.clientHeight || 450;

    // 켜진 서브 패널(쌓이는 순서대로). 차트 pane 인덱스는 active의 인덱스 + 1
    const enabled: Record<SubPane, boolean> = {
      vol: indicators.volume, rsi: indicators.rsi, obv: indicators.obv,
      short: indicators.short, credit: indicators.credit,
    };
    const active = SUB_PANES.filter((k) => enabled[k]);

    // 각 서브 패널 높이를 독립적으로 불러옴
    const rawH = active.map((k) => loadPaneH(PANE_KEYS[k], DEFAULT_SUB_H));
    // 합이 넘치면 비율대로 줄이고, 가격 패널 = 나머지 전부
    const { subH, priceH } = calcPaneLayout(CHART_HEIGHT, rawH);

    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

    // CSS 박스와 동일한 높이로 차트 생성 → JS가 DOM 높이를 변경해도 레이아웃 영향 없음
    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height: CHART_HEIGHT,
      layout: { 
        background: { color: 'transparent' }, 
        textColor: theme.text,
        fontSize: isMobile ? 10 : 12,
        attributionLogo: false,
        panes: {
          separatorColor: theme.border,
          separatorHoverColor: theme.border,
          enableResize: !isMobile, // 모바일: 커스텀 롱프레스 드래그로 대체
        },
      } as any,
      localization: {
        priceFormatter: (price: number) => formatAxisPrice(price, isMobile),
      },
      grid: { vertLines: { color: theme.grid }, horzLines: { color: theme.grid } },
      rightPriceScale: { borderColor: theme.border },
      timeScale: { borderColor: theme.border, fixLeftEdge: true, fixRightEdge: true },
      crosshair: { mode: CrosshairMode.Normal },
      handleScroll: {
        vertTouchDrag: false,
      },
    });

    // 캔들 시리즈 + 켜진 서브 패널 시리즈
    const series = addChartSeries(chart, candles, enabled, theme, shortSales, credit);

    // 각 패널 높이 개별 적용 (서브 패널이 서로의 크기에 영향을 주지 않음)
    // 높이를 비율(stretch factor)로 한 번에 준다. setHeight를 패널마다 차례로 부르면
    // 뒤 패널을 맞추느라 앞 패널이 줄어들어 서브 패널이 셋 이상일 때 납작해졌다
    chart.panes()[0].setStretchFactor(priceH);
    active.forEach((_, i) => chart.panes()[i + 1]?.setStretchFactor(subH[i]));

    // 보조지표 패널 좌상단 legend
    const { legends, repositionLegends, removeLegends } =
      createPaneLegends(wrapper, chart, theme, active, priceH, subH, shortSales, credit);

    // 켜진 서브 패널 높이를 각자 키로 저장 (드래그를 끝낼 때만 부른다)
    const saveSubHeights = createSaveSubHeights(chart, active);

    if (candles.length > 60) {
      chart.timeScale().setVisibleLogicalRange({
        from: candles.length - 60,
        to: candles.length - 1,
      });
    } else {
      chart.timeScale().fitContent();
    }

    // 크로스헤어 → legend·툴팁·인포바, 캔들 클릭 → 날짜 콜백
    subscribeCrosshair(chart, candles, series, legends, shortSales, credit, {
      tooltipRef, containerRef, showTooltipRef, hoveredDateRef, topInfoRef,
      overlayRef, memosRef, onDateClickRef,
    });

    // ResizeObserver
    const ro = new ResizeObserver(() => {
      if (containerRef.current) {
        chart.applyOptions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight
        });
        repositionLegends();
      }
    });
    ro.observe(containerRef.current);

    // 모바일 핀치 차단·구분선 롱프레스 드래그, 데스크톱 mouseup 높이 저장
    const detachPaneDrag = attachPaneDrag(containerRef.current, chart, repositionLegends, saveSubHeights);

    chartRef.current        = chart;
    candleSeriesRef.current = series.candleSeries;

    return () => {
      // 터치·마우스 리스너 해제, 롱프레스 타이머 정리
      detachPaneDrag();
      // 패널 legend 제거
      removeLegends();
      // 여기서 높이를 저장하지 않는다: 데이터 도착으로 막 만든 차트를 곧바로 다시 만들면
      // 레이아웃 전 높이(30px 안팎)가 저장돼 패널이 납작해졌다. 저장은 드래그를 끝낼 때만
      ro.disconnect();
      chart.remove();
      chartRef.current        = null;
      candleSeriesRef.current = null;
      overlayRef.current      = { ma: [], bbUpper: null, bbMid: null, bbLower: null };
    };
  // MA·BB는 이 effect의 dep에서 제외 → 오버레이 변경 시 차트 재생성 없음
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candles, isDark, indicators.volume, indicators.rsi, indicators.obv, indicators.short, indicators.credit, shortSales, credit]);

  // ── Effect 2: 오버레이 시리즈만 교체 (차트 재생성 없음) ─────────────────────

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || candles.length === 0) return;
    replaceOverlays(chart, overlayRef, candles, indicators.ma, indicators.bb);
  // Effect 1의 deps를 모두 포함 → Effect 1이 차트를 재생성하면 Effect 2도 반드시 실행
  // + maKey, bb → MA/BB만 바뀔 때는 Effect 2만 실행 (차트 재생성 없음)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candles, isDark, indicators.volume, indicators.rsi, indicators.obv, indicators.short, indicators.credit, shortSales, credit, maKey, indicators.bb]);

  return (
    <div ref={wrapperRef} className="relative w-full h-[450px] md:h-[590px]">
      <div ref={containerRef} className="absolute inset-0" style={{ touchAction: 'pan-y' }} />
      <div
        ref={tooltipRef}
        style={{ display: 'none' }}
        className="pointer-events-none absolute z-10 rounded-lg border border-border bg-card/85 px-2.5 py-2 text-foreground shadow-md backdrop-blur-sm"
      />
    </div>
  );
}
