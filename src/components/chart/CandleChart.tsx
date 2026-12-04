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
 */

'use client';

import {
  createChart,
  CrosshairMode,
  CandlestickSeries,
  LineSeries,
  HistogramSeries,
  IChartApi,
  ISeriesApi,
  CandlestickData,
  LineData,
  Time,
} from 'lightweight-charts';
import { useEffect, useRef, useMemo, type RefObject } from 'react';
import type { Candle } from '@/types/stock';
import { calcMA, calcBB, calcRSI, calcOBV } from '@/lib/indicators';
import type { ShortSalePoint, CreditPoint } from '@/lib/short-credit';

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

function buildDefaultInfoHtml(): string {
  return (
    `<div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap">` +
    `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">시&nbsp;</span>0</span>` +
    `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">고&nbsp;</span>0</span>` +
    `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">저&nbsp;</span>0</span>` +
    `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">종&nbsp;</span>0</span>` +
    `<span style="font-size:11px;opacity:0.45">0 (0.00%)</span>` +
    `</div>` +
    `<div style="display:flex;gap:6px;align-items:center;font-size:10px;opacity:0.35">` +
    `<span>✎ 캔들을 선택하세요</span>` +
    `</div>`
  );
}

const MA_COLORS: Record<number, string> = {
  5:   'rgba(217,119,  6, 0.75)',
  20:  'rgba( 37, 99,235, 0.75)',
  60:  'rgba(220, 38, 38, 0.75)',
  120: 'rgba( 22,163, 74, 0.75)',
};
const MA_SOLID: Record<number, string> = {
  5: '#d97706', 20: '#2563eb', 60: '#dc2626', 120: '#16a34a',
};

// 글자·격자·테두리는 globals.css 토큰(--muted-foreground, --muted, --border)을 카드 면(흰색 / 다크 --card)에 얹은 색에 맞춘다
const CHART_COLORS = {
  dark:  { text: '#999fa7', grid: '#1f2226', border: '#2b2e33', volUp: '#ef4444', volDown: '#3b82f6' },
  light: { text: '#60676f', grid: '#f0f2f4', border: '#e1e4e8', volUp: '#ef4444', volDown: '#3b82f6' },
};

const DEFAULT_SUB_H = 100; // 서브 패널 기본 높이

// 서브 패널별 독립 키 — 추가/제거 시 다른 패널 높이에 영향 없음
// 가격 패널 높이는 저장하지 않음 (항상 PANE_AREA - subTotal 로 계산)
// 서브 패널은 이 객체의 키 순서대로 위에서 아래로 쌓인다
const PANE_KEYS = {
  vol: 'pane-h-vol',
  rsi: 'pane-h-rsi',
  obv: 'pane-h-obv',
  short: 'pane-h-short',
  credit: 'pane-h-credit',
} as const;
type SubPane = keyof typeof PANE_KEYS;
const SUB_PANES = Object.keys(PANE_KEYS) as SubPane[];

const SHORT_COLOR  = '#f59e0b';
const CREDIT_COLOR = '#f472b6';

function loadPaneH(key: string, def: number): number {
  try {
    const v = Number(localStorage.getItem(key));
    // 드래그 최소 높이(50) 미만·숫자 아님은 레이아웃 전 값이 저장된 것으로 보고 기본값을 쓴다
    return Number.isFinite(v) && v >= 50 ? v : def;
  } catch { return def; }
}
function savePaneH(key: string, h: number) {
  try { localStorage.setItem(key, String(h)); } catch { /* ignore */ }
}

const fmt = (n: number) => n.toLocaleString('ko-KR');
const fmtObv = (p: number) => {
  const a = Math.abs(p), s = p < 0 ? '-' : '';
  if (a >= 1e9) return `${s}${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${s}${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `${s}${(a / 1e3).toFixed(0)}K`;
  return `${s}${a}`;
};
const fmtPct = (p: number) => `${p.toFixed(2)}%`;
function lineVal(seriesData: Map<ISeriesApi<'Line'>, unknown>, s: ISeriesApi<'Line'>): number | null {
  return (seriesData.get(s) as LineData | undefined)?.value ?? null;
}

export default function CandleChart({
  candles, indicators, isDark, memos, onDateClick, topInfoRef,
  shortSales = NO_SHORT, credit = NO_CREDIT,
}: Props) {
  const wrapperRef      = useRef<HTMLDivElement>(null);
  const containerRef    = useRef<HTMLDivElement>(null);
  const tooltipRef      = useRef<HTMLDivElement>(null);
  // 스테일 클로저 없이 툴팁 on/off를 crosshairMove 콜백에서 읽기 위한 ref
  const showTooltipRef  = useRef(indicators.tooltip);
  // 메모 Map ref — 클릭/크로스헤어 콜백에서 최신 값 읽기 위한 ref
  const memosRef        = useRef<Map<string, string>>(memos ?? new Map());
  const onDateClickRef  = useRef<((date: string) => void) | undefined>(onDateClick);
  // 크로스헤어가 현재 가리키는 날짜 — 모바일에서 탭 좌표 오차 없이 정확한 날짜 전달
  const hoveredDateRef  = useRef<string | null>(null);

  // memos / onDateClick 변경 시 ref 동기화
  useEffect(() => { memosRef.current = memos ?? new Map(); }, [memos]);
  useEffect(() => { onDateClickRef.current = onDateClick; }, [onDateClick]);

  // indicators.tooltip 변경 시 ref 동기화 + 툴팁/인포바 즉시 처리
  useEffect(() => {
    showTooltipRef.current = indicators.tooltip;
    if (!indicators.tooltip && tooltipRef.current) {
      tooltipRef.current.style.display = 'none';
    }
    const ti = topInfoRef?.current;
    if (ti) {
      if (indicators.tooltip) {
        ti.style.display = 'none';
      } else {
        ti.innerHTML = buildDefaultInfoHtml();
        ti.style.display = 'block';
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indicators.tooltip, topInfoRef]);

  // 상단 인포바 메모 버튼 클릭 처리
  useEffect(() => {
    const el = topInfoRef?.current;
    if (!el) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.dataset.memoBtn && hoveredDateRef.current && onDateClickRef.current) {
        onDateClickRef.current(hoveredDateRef.current);
      }
    };
    el.addEventListener('click', handleClick);
    return () => el.removeEventListener('click', handleClick);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topInfoRef]);

  // 차트 인스턴스 + 시리즈 ref (effect 간 공유)
  const chartRef        = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const overlayRef      = useRef<{
    ma:      { period: number; s: ISeriesApi<'Line'> }[];
    bbUpper: ISeriesApi<'Line'> | null;
    bbMid:   ISeriesApi<'Line'> | null;
    bbLower: ISeriesApi<'Line'> | null;
  }>({ ma: [], bbUpper: null, bbMid: null, bbLower: null });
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
    const TIMESCALE_H = 28;
    const MIN_PRICE_H = 150;
    const PANE_AREA = CHART_HEIGHT - TIMESCALE_H;

    // 켜진 서브 패널(쌓이는 순서대로). 차트 pane 인덱스는 active의 인덱스 + 1
    const enabled: Record<SubPane, boolean> = {
      vol: indicators.volume, rsi: indicators.rsi, obv: indicators.obv,
      short: indicators.short, credit: indicators.credit,
    };
    const active = SUB_PANES.filter((k) => enabled[k]);

    // 각 서브 패널 높이를 독립적으로 불러옴
    const rawH = active.map((k) => loadPaneH(PANE_KEYS[k], DEFAULT_SUB_H));
    const rawSubTotal = rawH.reduce((a, b) => a + b, 0);

    // 서브 패널 합계가 허용 범위를 초과하면 비율에 맞게 스케일
    // → 합계가 항상 PANE_AREA와 일치해 lwc 내부 정규화가 발생하지 않음
    const maxSubH = PANE_AREA - MIN_PRICE_H;
    const scale   = rawSubTotal > maxSubH && rawSubTotal > 0 ? maxSubH / rawSubTotal : 1;
    const subH    = rawH.map((h) => Math.round(h * scale));
    const subTotal = subH.reduce((a, b) => a + b, 0);

    // 가격 패널 = 나머지 전부 (항상 >= MIN_PRICE_H, lwc 정규화 없음)
    const priceH = PANE_AREA - subTotal;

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
        priceFormatter: (price: number) => {
          const a = Math.abs(price);
          // 모바일은 축 폭을 아끼려고 줄여 쓴다. 1만 미만(지수, 저가주)은 줄이면 눈금이 같은 글자가 되니 그대로 둔다
          if (isMobile && a >= 10000) {
            if (a >= 1000000) return (price / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
            return (price / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
          }
          // 공매도 비중·신용잔고율 같은 % 패널은 소수점이 필요하다(반올림하면 축이 0으로 보인다)
          if (a < 100 && !Number.isInteger(price)) return price.toFixed(2);
          return Math.round(price).toLocaleString('en-US');
        },
      },
      grid: { vertLines: { color: theme.grid }, horzLines: { color: theme.grid } },
      rightPriceScale: { borderColor: theme.border },
      timeScale: { borderColor: theme.border, fixLeftEdge: true, fixRightEdge: true },
      crosshair: { mode: CrosshairMode.Normal },
      handleScroll: {
        vertTouchDrag: false,
      },
    });

    // 캔들 시리즈
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#ef4444', downColor: '#3b82f6',
      borderUpColor: '#ef4444', borderDownColor: '#3b82f6',
      wickUpColor: '#ef4444', wickDownColor: '#3b82f6',
    }, 0);
    candleSeries.setData(candles.map((c) => ({
      time: c.date as Time, open: c.open, high: c.high, low: c.low, close: c.close,
    })));

    const candleMap = new Map(candles.map((c) => [c.date, c]));

    // RSI / OBV 시리즈 ref (툴팁에서 읽음)
    let rsiS: ISeriesApi<'Line'> | null = null;
    let obvS: ISeriesApi<'Line'> | null = null;
    let nextPane = 1;

    if (indicators.volume) {
      chart.addPane();
      chart.addSeries(HistogramSeries, {
        priceScaleId: 'volume', priceLineVisible: false, lastValueVisible: false,
      }, nextPane).setData(candles.map((c, i) => {
        const prevVol = i > 0 ? candles[i - 1].volume : 0;
        return {
          time: c.date as Time, value: c.volume,
          color: c.volume >= prevVol ? theme.volUp : theme.volDown,
        };
      }));
      nextPane++;
    }

    if (indicators.rsi) {
      chart.addPane();
      const rsiData = calcRSI(candles);
      rsiS = chart.addSeries(LineSeries, {
        color: '#a78bfa', lineWidth: 1,
        priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: true,
      }, nextPane);
      rsiS.setData(rsiData.map((d) => ({ time: d.time as Time, value: d.value })));
      if (rsiData.length > 0) {
        const t0 = rsiData[0].time as Time, t1 = rsiData[rsiData.length - 1].time as Time;
        for (const [level, color] of [
          [70, 'rgba(239,68,68,0.4)'], [50, 'rgba(161,161,170,0.35)'], [30, 'rgba(59,130,246,0.4)'],
        ] as [number, string][]) {
          chart.addSeries(LineSeries, { color, lineWidth: 1, lineStyle: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }, nextPane)
            .setData([{ time: t0, value: level }, { time: t1, value: level }]);
        }
      }
      nextPane++;
    }

    if (indicators.obv) {
      chart.addPane();
      obvS = chart.addSeries(LineSeries, {
        color: '#34d399', lineWidth: 1, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: true,
        priceFormat: { type: 'custom', formatter: fmtObv, minMove: 1 },
      }, nextPane);
      obvS.setData(calcOBV(candles).map((d) => ({ time: d.time as Time, value: d.value })));
      nextPane++;
    }

    // 공매도·신용잔고: 점은 봉 날짜에 맞춰 넘어온다. 데이터 없는 날은 점이 없다(0으로 채우지 않음)
    const shortMap  = new Map(shortSales.map((p) => [p.time, p]));
    const creditMap = new Map(credit.map((p) => [p.time, p]));

    if (indicators.short) {
      chart.addPane();
      chart.addSeries(HistogramSeries, {
        color: SHORT_COLOR + 'b3', priceLineVisible: false, lastValueVisible: true,
        priceFormat: { type: 'custom', formatter: fmtPct, minMove: 0.01 },
      }, nextPane).setData(shortSales.map((p) => ({ time: p.time as Time, value: p.ratio })));
      nextPane++;
    }

    if (indicators.credit) {
      chart.addPane();
      chart.addSeries(LineSeries, {
        color: CREDIT_COLOR, lineWidth: 1, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: true,
        priceFormat: { type: 'custom', formatter: fmtPct, minMove: 0.01 },
      }, nextPane).setData(credit.map((p) => ({ time: p.time as Time, value: p.rate })));
      nextPane++;
    }

    // 각 패널 높이 개별 적용 (서브 패널이 서로의 크기에 영향을 주지 않음)
    // 높이를 비율(stretch factor)로 한 번에 준다. setHeight를 패널마다 차례로 부르면
    // 뒤 패널을 맞추느라 앞 패널이 줄어들어 서브 패널이 셋 이상일 때 납작해졌다
    chart.panes()[0].setStretchFactor(priceH);
    active.forEach((_, i) => chart.panes()[i + 1]?.setStretchFactor(subH[i]));

    // 보조지표 패널 좌상단 legend div — 래퍼 div에 직접 붙여 pane DOM 의존성 제거
    const mkLegend = (topY: number): HTMLDivElement => {
      const d = document.createElement('div');
      d.style.cssText = `position:absolute;top:${topY + 4}px;left:4px;z-index:20;font-size:11px;color:${theme.text};opacity:0.8;pointer-events:none;white-space:nowrap;`;
      wrapper.appendChild(d);
      return d;
    };
    const legends: Partial<Record<SubPane, HTMLDivElement>> = {};
    {
      let y = priceH;
      active.forEach((k, i) => { legends[k] = mkLegend(y); y += subH[i]; });
    }

    // 공매도·신용잔고 legend 문구 (점이 없으면 '-')
    const shortLegend = (p: ShortSalePoint | undefined) =>
      p
        ? `공매도&nbsp;${p.volume !== null ? fmt(p.volume) : '-'}&nbsp;<span style="color:${SHORT_COLOR};font-weight:600">${fmtPct(p.ratio)}</span>`
        : `공매도&nbsp;<span style="opacity:0.6">-</span>`;
    const creditLegend = (p: CreditPoint | undefined) =>
      p
        ? `신용잔고율&nbsp;<span style="color:${CREDIT_COLOR};font-weight:600">${fmtPct(p.rate)}</span>${p.shares !== null ? `&nbsp;잔고&nbsp;${fmt(p.shares)}` : ''}`
        : `신용잔고율&nbsp;<span style="opacity:0.6">-</span>`;
    // 처음에는 마지막 점을 보여 준다(크로스헤어를 움직이면 그 봉 값으로 바뀜)
    if (legends.short) legends.short.innerHTML = shortLegend(shortSales[shortSales.length - 1]);
    if (legends.credit) legends.credit.innerHTML = creditLegend(credit[credit.length - 1]);

    // 패널 드래그 / 리사이즈 후 legend top 위치 재계산
    const repositionLegends = () => {
      const panes = chart.panes();
      let cumY = panes[0].getHeight();
      active.forEach((k, i) => {
        const lg = legends[k];
        if (lg) lg.style.top = `${cumY + 4}px`;
        cumY += panes[i + 1]?.getHeight() ?? 0;
      });
    };

    // 켜진 서브 패널 높이를 각자 키로 저장
    const saveSubHeights = () => {
      const panes = chart.panes();
      active.forEach((k, i) => {
        const p = panes[i + 1];
        if (p) savePaneH(PANE_KEYS[k], p.getHeight());
      });
    };

    if (candles.length > 60) {
      chart.timeScale().setVisibleLogicalRange({
        from: candles.length - 60,
        to: candles.length - 1,
      });
    } else {
      chart.timeScale().fitContent();
    }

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
          const rc = v >= 70 ? '#ef4444' : v <= 30 ? '#3b82f6' : '#a78bfa';
          legends.rsi.innerHTML = `RSI&nbsp;<span style="color:${rc};font-weight:600">${v.toFixed(2)}</span>`;
        }
      }
      if (obvS && legends.obv) {
        const v = lineVal(sd, obvS);
        if (v !== null) legends.obv.textContent = `OBV ${fmtObv(v)}`;
      }
      if (legends.short)  legends.short.innerHTML  = shortLegend(shortMap.get(candle.date));
      if (legends.credit) legends.credit.innerHTML = creditLegend(creditMap.get(candle.date));

      const isUp = candle.close >= candle.open;
      const up = '#ef4444', dn = '#3b82f6', cl = isUp ? up : dn;
      const chg = candle.close - candle.open;
      const pct = ((chg / candle.open) * 100).toFixed(2);

      // tooltip이 꺼져 있으면 상단 인포바로 대체
      if (!showTooltipRef.current) {
        tooltip.style.display = 'none';
        const topInfo = topInfoRef?.current;
        if (topInfo) {
          // 1줄: 날짜 + OHLCV + 등락
          let infoHtml =
            `<div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap">` +
            `<span style="opacity:0.45;font-size:10px">${candle.date}</span>` +
            `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">시&nbsp;</span>${fmt(candle.open)}</span>` +
            `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">고&nbsp;</span><span style="color:${up}">${fmt(candle.high)}</span></span>` +
            `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">저&nbsp;</span><span style="color:${dn}">${fmt(candle.low)}</span></span>` +
            `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">종&nbsp;</span><span style="color:${cl};font-weight:600">${fmt(candle.close)}</span></span>` +
            `<span style="font-size:11px;color:${cl}">${isUp ? '+' : ''}${fmt(chg)}&nbsp;(${isUp ? '+' : ''}${pct}%)</span>` +
            `</div>`;

          // 2줄: MA
          const maItems: string[] = [];
          for (const { period, s } of [...overlayRef.current.ma].sort((a, b) => a.period - b.period)) {
            const v = lineVal(sd, s);
            if (v !== null) maItems.push(`<span><span style="color:${MA_SOLID[period]};font-size:10px">MA${period}&nbsp;</span>${fmt(Math.round(v))}</span>`);
          }
          if (maItems.length > 0) {
            infoHtml += `<div style="display:flex;gap:8px;flex-wrap:wrap;font-size:11px">${maItems.join('')}</div>`;
          }

          // 3줄: BB
          const { bbUpper, bbMid, bbLower } = overlayRef.current;
          const bbItems: string[] = [];
          if (bbUpper) { const v = lineVal(sd, bbUpper); if (v !== null) bbItems.push(`<span><span style="color:#818cf8;font-size:10px">BB상&nbsp;</span>${fmt(Math.round(v))}</span>`); }
          if (bbMid)   { const v = lineVal(sd, bbMid);   if (v !== null) bbItems.push(`<span><span style="color:#6366f1;font-size:10px">BB중&nbsp;</span>${fmt(Math.round(v))}</span>`); }
          if (bbLower) { const v = lineVal(sd, bbLower);  if (v !== null) bbItems.push(`<span><span style="color:#818cf8;font-size:10px">BB하&nbsp;</span>${fmt(Math.round(v))}</span>`); }
          if (bbItems.length > 0) {
            infoHtml += `<div style="display:flex;gap:8px;flex-wrap:wrap;font-size:11px">${bbItems.join('')}</div>`;
          }

          // 4줄: 메모 + 추가/수정 버튼
          const memo = memosRef.current.get(candle.date);
          if (memo) {
            const preview = memo.length > 50 ? memo.slice(0, 50) + '…' : memo;
            infoHtml +=
              `<div style="display:flex;gap:6px;align-items:center;font-size:10px">` +
              `<span style="color:#a78bfa">✎&nbsp;${preview}</span>` +
              `<button data-memo-btn="1" style="font-size:10px;color:#a78bfa;border:1px solid rgba(167,139,250,0.4);border-radius:4px;padding:0 5px;background:transparent;cursor:pointer;pointer-events:auto;line-height:1.6">수정</button>` +
              `</div>`;
          } else {
            infoHtml +=
              `<div style="display:flex;gap:6px;align-items:center;font-size:10px">` +
              `<span style="opacity:0.35">✎ 메모</span>` +
              `<button data-memo-btn="1" style="font-size:10px;opacity:0.5;border:1px solid rgba(128,128,128,0.35);border-radius:4px;padding:0 5px;background:transparent;cursor:pointer;pointer-events:auto;line-height:1.6">추가</button>` +
              `</div>`;
          }

          topInfo.innerHTML = infoHtml;
          topInfo.style.display = 'block';
        }
        return;
      }

      // ── OHLCV (툴팁) ─────────────────────────────────────────────────────────
      let html = `
        <div style="font-size:10px;opacity:0.45;margin-bottom:4px;letter-spacing:0.02em">${candle.date}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 12px;font-size:11px;line-height:1.6">
          <div><span style="opacity:0.45;font-size:10px">시&nbsp;</span>${fmt(candle.open)}</div>
          <div><span style="opacity:0.45;font-size:10px">고&nbsp;</span><span style="color:${up}">${fmt(candle.high)}</span></div>
          <div><span style="opacity:0.45;font-size:10px">저&nbsp;</span><span style="color:${dn}">${fmt(candle.low)}</span></div>
          <div><span style="opacity:0.45;font-size:10px">종&nbsp;</span><span style="color:${cl};font-weight:600">${fmt(candle.close)}</span></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:3px;font-size:11px;line-height:1.4">
          <span style="color:${cl}">${isUp ? '+' : ''}${fmt(chg)}&nbsp;(${isUp ? '+' : ''}${pct}%)</span>
          <span style="opacity:0.35;font-size:10px">${fmtObv(candle.volume)}</span>
        </div>`;

      // ── MA·BB만 툴팁에 표시 (RSI·OBV·거래량은 각 패널 legend로 이동) ──────────
      const indItems: string[] = [];
      for (const { period, s } of [...overlayRef.current.ma].sort((a, b) => a.period - b.period)) {
        const v = lineVal(sd, s);
        if (v !== null) indItems.push(`<div><span style="color:${MA_SOLID[period]};font-size:10px">MA${period}&nbsp;</span>${fmt(Math.round(v))}</div>`);
      }
      const { bbUpper, bbMid, bbLower } = overlayRef.current;
      if (bbUpper) { const v = lineVal(sd, bbUpper); if (v !== null) indItems.push(`<div><span style="color:#818cf8;font-size:10px">BB상&nbsp;</span>${fmt(Math.round(v))}</div>`); }
      if (bbMid)   { const v = lineVal(sd, bbMid);   if (v !== null) indItems.push(`<div><span style="color:#6366f1;font-size:10px">BB중&nbsp;</span>${fmt(Math.round(v))}</div>`); }
      if (bbLower) { const v = lineVal(sd, bbLower);  if (v !== null) indItems.push(`<div><span style="color:#818cf8;font-size:10px">BB하&nbsp;</span>${fmt(Math.round(v))}</div>`); }
      if (indItems.length > 0) {
        html += `<div style="margin-top:5px;padding-top:5px;border-top:1px solid rgba(128,128,128,0.15);display:grid;grid-template-columns:1fr 1fr;gap:2px 12px;font-size:11px;line-height:1.6">${indItems.join('')}</div>`;
      }

      // ── 메모 (내용 직접 표시) ──────────────────────────────────────────────────
      const memo = memosRef.current.get(candle.date);
      if (memo) {
        // 긴 메모는 말줄임 처리
        const preview = memo.length > 60 ? memo.slice(0, 60) + '…' : memo;
        html += `<div style="margin-top:5px;padding-top:5px;border-top:1px solid rgba(167,139,250,0.3);font-size:10px;color:#a78bfa;line-height:1.5;word-break:break-all">✎&nbsp;${preview}</div>`;
      } else if (onDateClickRef.current) {
        // 메모를 받지 않는 차트(지수)에는 안내를 띄우지 않는다
        html += `<div style="margin-top:5px;padding-top:5px;border-top:1px solid rgba(128,128,128,0.12);font-size:10px;opacity:0.3">✎ 클릭하면 메모 추가</div>`;
      }

      tooltip.innerHTML = html;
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

    // ── 모바일 터치 핸들러 ────────────────────────────────────────────────────────
    const el = containerRef.current;

    // (A) 핀치 제스처를 사파리가 가로채지 않도록 차단 (passive:false 필수)
    const blockPinch = (e: TouchEvent) => {
      if (e.touches.length >= 2) e.preventDefault();
    };

    // (B) 구분선 롱프레스 드래그
    //     enableResize:false 로 기본 드래그 비활성화 → 한 손가락 500ms 유지 시에만 이동
    const SEP_HIT  = 16; // 히트 영역 px
    const LP_MS    = 500; // 롱프레스 판정 ms
    const MOVE_THR = 8;  // 이 이상 움직이면 롱프레스 취소 px

    let sepState: 'idle' | 'detecting' | 'dragging' = 'idle';
    let lpTimer: ReturnType<typeof setTimeout> | null = null;
    let sepIdx = -1;
    let sepTid = -1;   // touch identifier
    let sepY0  = 0;
    let baseH: number[] = [];

    const getSepYs = (): number[] => {
      const ys: number[] = [];
      let y = 0;
      for (const p of chart.panes().slice(0, -1)) { y += p.getHeight(); ys.push(y); }
      return ys;
    };

    const onSepStart = (e: TouchEvent) => {
      // 멀티터치 진입 시 롱프레스 취소
      if (e.touches.length >= 2) {
        if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }
        sepState = 'idle'; sepIdx = -1;
        return;
      }
      if (e.touches.length !== 1 || sepState !== 'idle') return;

      const t = e.touches[0];
      const rect = el.getBoundingClientRect();
      const y = t.clientY - rect.top;
      const idx = getSepYs().findIndex(sy => Math.abs(y - sy) < SEP_HIT);
      if (idx === -1) return;

      e.preventDefault(); // 구분선 근처는 스크롤 차단 후 롱프레스 판정
      sepState = 'detecting';
      sepIdx   = idx;
      sepY0    = y;
      sepTid   = t.identifier;

      lpTimer = setTimeout(() => {
        if (sepState === 'detecting') {
          sepState = 'dragging';
          baseH = chart.panes().map(p => p.getHeight());
        }
      }, LP_MS);
    };

    const onSepMove = (e: TouchEvent) => {
      if (sepState === 'idle') return;
      const t = Array.from(e.touches).find(x => x.identifier === sepTid);
      if (!t) return;

      const rect = el.getBoundingClientRect();
      const y = t.clientY - rect.top;

      if (sepState === 'detecting') {
        if (Math.abs(y - sepY0) > MOVE_THR) {
          if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }
          sepState = 'idle';
        }
        return;
      }

      // dragging
      e.preventDefault();
      const delta = y - sepY0;
      const panes = chart.panes();
      panes[sepIdx].setHeight(Math.max(50, baseH[sepIdx] + delta));
      if (sepIdx + 1 < panes.length)
        panes[sepIdx + 1].setHeight(Math.max(50, baseH[sepIdx + 1] - delta));
      repositionLegends();
    };

    const onSepEnd = (e: TouchEvent) => {
      if (sepState === 'idle') return;
      if (Array.from(e.touches).some(x => x.identifier === sepTid)) return;

      if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }

      if (sepState === 'dragging') saveSubHeights();
      sepState = 'idle'; sepIdx = -1;
    };

    el.addEventListener('touchstart', blockPinch,  { passive: false });
    el.addEventListener('touchmove',  blockPinch,  { passive: false });
    el.addEventListener('touchstart', onSepStart,  { passive: false });
    el.addEventListener('touchmove',  onSepMove,   { passive: false });
    el.addEventListener('touchend',   onSepEnd);
    // 데스크톱은 lwc 기본 패널 리사이즈를 쓰므로 마우스를 뗄 때 높이를 저장한다
    el.addEventListener('mouseup',    saveSubHeights);

    chartRef.current        = chart;
    candleSeriesRef.current = candleSeries;

    return () => {
      el.removeEventListener('touchstart', blockPinch);
      el.removeEventListener('touchmove',  blockPinch);
      el.removeEventListener('touchstart', onSepStart);
      el.removeEventListener('touchmove',  onSepMove);
      el.removeEventListener('touchend',   onSepEnd);
      el.removeEventListener('mouseup',    saveSubHeights);
      if (lpTimer) clearTimeout(lpTimer);
      // 패널 legend 제거
      Object.values(legends).forEach(lg => lg?.remove());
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

    // 기존 오버레이 제거
    for (const { s } of overlayRef.current.ma) chart.removeSeries(s);
    if (overlayRef.current.bbUpper) chart.removeSeries(overlayRef.current.bbUpper);
    if (overlayRef.current.bbMid)   chart.removeSeries(overlayRef.current.bbMid);
    if (overlayRef.current.bbLower) chart.removeSeries(overlayRef.current.bbLower);
    overlayRef.current = { ma: [], bbUpper: null, bbMid: null, bbLower: null };

    // 이평선 추가 (긴 기간 먼저 → 단기선이 위에 렌더)
    const newMa: typeof overlayRef.current.ma = [];
    for (const period of [...indicators.ma].sort((a, b) => b - a)) {
      const s = chart.addSeries(LineSeries, {
        color: MA_COLORS[period] ?? 'rgba(148,163,184,0.6)',
        lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false,
      }, 0);
      s.setData(calcMA(candles, period).map((d) => ({ time: d.time as Time, value: d.value })));
      newMa.push({ period, s });
    }
    overlayRef.current.ma = newMa;

    // 볼린저밴드 추가
    if (indicators.bb) {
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
