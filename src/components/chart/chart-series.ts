// 캔들 차트에 캔들 시리즈와 켜진 서브 패널(거래량·RSI·OBV·공매도·신용잔고)의 패널·시리즈를 붙인다.
// 서브 패널은 PANE_KEYS 순서대로 pane 1부터 쌓인다.

import {
  CandlestickSeries,
  LineSeries,
  HistogramSeries,
  type IChartApi,
  type ISeriesApi,
  type Time,
} from 'lightweight-charts';
import type { Candle } from '@/types/stock';
import { calcRSI, calcOBV } from '@/lib/indicators';
import type { ShortSalePoint, CreditPoint } from '@/lib/short-credit';
import { fmtObv, fmtPct, SHORT_COLOR, CREDIT_COLOR } from '@/lib/chart-format';
import type { ChartTheme, SubPane } from './chart-constants';

export interface ChartSeries {
  candleSeries: ISeriesApi<'Candlestick'>;
  /** RSI / OBV 시리즈 (legend에서 읽음). 패널이 꺼져 있으면 null */
  rsiS: ISeriesApi<'Line'> | null;
  obvS: ISeriesApi<'Line'> | null;
}

export function addChartSeries(
  chart: IChartApi,
  candles: Candle[],
  enabled: Record<SubPane, boolean>,
  theme: ChartTheme,
  shortSales: ShortSalePoint[],
  credit: CreditPoint[],
): ChartSeries {
  // 캔들 시리즈
  const candleSeries = chart.addSeries(CandlestickSeries, {
    upColor: '#ef4444', downColor: '#3b82f6',
    borderUpColor: '#ef4444', borderDownColor: '#3b82f6',
    wickUpColor: '#ef4444', wickDownColor: '#3b82f6',
  }, 0);
  candleSeries.setData(candles.map((c) => ({
    time: c.date as Time, open: c.open, high: c.high, low: c.low, close: c.close,
  })));

  // RSI / OBV 시리즈 ref (패널 legend가 읽음)
  let rsiS: ISeriesApi<'Line'> | null = null;
  let obvS: ISeriesApi<'Line'> | null = null;
  let nextPane = 1;

  if (enabled.vol) {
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

  if (enabled.rsi) {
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

  if (enabled.obv) {
    chart.addPane();
    obvS = chart.addSeries(LineSeries, {
      color: '#34d399', lineWidth: 1, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: true,
      priceFormat: { type: 'custom', formatter: fmtObv, minMove: 1 },
    }, nextPane);
    obvS.setData(calcOBV(candles).map((d) => ({ time: d.time as Time, value: d.value })));
    nextPane++;
  }

  if (enabled.short) {
    chart.addPane();
    chart.addSeries(HistogramSeries, {
      color: SHORT_COLOR + 'b3', priceLineVisible: false, lastValueVisible: true,
      priceFormat: { type: 'custom', formatter: fmtPct, minMove: 0.01 },
    }, nextPane).setData(shortSales.map((p) => ({ time: p.time as Time, value: p.ratio })));
    nextPane++;
  }

  if (enabled.credit) {
    chart.addPane();
    chart.addSeries(LineSeries, {
      color: CREDIT_COLOR, lineWidth: 1, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: true,
      priceFormat: { type: 'custom', formatter: fmtPct, minMove: 0.01 },
    }, nextPane).setData(credit.map((p) => ({ time: p.time as Time, value: p.rate })));
    nextPane++;
  }

  return { candleSeries, rsiS, obvS };
}
