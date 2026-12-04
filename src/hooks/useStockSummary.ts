/**
 * 종목 요약(`/api/stocks/[code]/summary`)과 호가(`/api/stocks/[code]/orderbook`)를
 * TanStack Query로 읽고 장중에는 주기적으로 다시 받는 훅.
 *
 * 요약은 "투자 정보" 패널과 기업정보 탭의 동일업종 비교가 같은 쿼리 키(`stock-summary`)를
 * 나눠 써서 요청이 하나로 합쳐집니다.
 */

'use client';

import { useQuery } from '@tanstack/react-query';
import type { OrderBook, StockSummary } from '@/lib/stock-summary';
import { isMarketOpen } from '@/hooks/useTodayCandle';

/** 요약 장중 폴링 주기 */
const SUMMARY_OPEN_POLL_MS = 30_000;
/** 요약 장 밖 폴링 주기(개장을 놓치지 않을 만큼만) */
const SUMMARY_CLOSED_POLL_MS = 5 * 60_000;
/** 호가 장중 폴링 주기. 장 밖에는 다시 받지 않는다 */
const ORDERBOOK_OPEN_POLL_MS = 15_000;

async function getData<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  const json = (await res.json()) as { data: T };
  return json.data;
}

/** 종목 요약(지표·컨센서스·동일업종 + 현재가) */
export function useStockSummary(code: string) {
  return useQuery({
    queryKey: ['stock-summary', code],
    queryFn: () => getData<StockSummary>(`/api/stocks/${code}/summary`),
    staleTime: 20_000,
    retry: 1,
    refetchInterval: (query) =>
      query.state.data?.marketStatus === 'OPEN' || isMarketOpen()
        ? SUMMARY_OPEN_POLL_MS
        : SUMMARY_CLOSED_POLL_MS,
  });
}

/** 매도·매수 5단계 호가 */
export function useOrderBook(code: string) {
  return useQuery({
    queryKey: ['stock-orderbook', code],
    queryFn: () => getData<OrderBook>(`/api/stocks/${code}/orderbook`),
    staleTime: 10_000,
    retry: 1,
    refetchInterval: () => (isMarketOpen() ? ORDERBOOK_OPEN_POLL_MS : false),
  });
}
