/**
 * 거래소별 일봉을 다루는 순수 함수. 지금은 KRX·NXT 일봉 합치기(`mergeCandles`)만 있다.
 *
 * 읽기는 `components/stock/StockChartSection.tsx`의 `fetchCandles`, 주봉·월봉 묶기는 `lib/indicators.ts`의 `aggregateCandles`가 맡는다.
 */

import type { Candle } from '@/types/stock';

/** KRX·NXT 일봉을 날짜 기준으로 합산 (고가=max, 저가=min, 거래량=합계, 종가=KRX 기준) */
export function mergeCandles(krx: Candle[], nxt: Candle[]): Candle[] {
  const nxtMap = new Map(nxt.map((c) => [c.date, c]));
  return krx.map((k) => {
    const n = nxtMap.get(k.date);
    if (!n) return k;
    return {
      date: k.date,
      open: k.open,
      high: Math.max(k.high, n.high),
      low: Math.min(k.low, n.low),
      close: k.close,
      volume: k.volume + n.volume,
    };
  });
}
