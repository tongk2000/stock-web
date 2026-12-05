/** 시장 지수 요약(`/api/market/indices`)을 TanStack Query로 읽고 장중 30초·그 밖 5분마다 다시 받는 훅. */
'use client';

import { useQuery } from '@tanstack/react-query';
import type { MarketOverview } from '@/lib/market-index';

/** 장중 폴링 주기 */
const OPEN_POLL_MS = 30_000;
/** 장이 닫혀 있을 때 폴링 주기(개장을 놓치지 않을 만큼만) */
const CLOSED_POLL_MS = 5 * 60_000;

async function fetchOverview(): Promise<MarketOverview> {
  const res = await fetch('/api/market/indices');
  if (!res.ok) throw new Error(`market overview ${res.status}`);
  return res.json();
}

/**
 * 시장 요약(`/api/market/indices`)을 읽고 주기적으로 다시 받습니다.
 * 헤더 지수 띠와 홈·지수 페이지가 같은 쿼리 키를 써서 요청이 하나로 합쳐집니다.
 * `initial`은 서버 페이지가 미리 읽은 값(있으면 첫 화면부터 숫자가 보인다).
 */
export function useMarketOverview(initial?: MarketOverview) {
  return useQuery({
    queryKey: ['market-overview'],
    queryFn: fetchOverview,
    initialData: initial,
    initialDataUpdatedAt: initial ? new Date(initial.fetchedAt).getTime() : undefined,
    staleTime: 20_000,
    refetchInterval: (query) =>
      query.state.data?.domestic.some((d) => d.marketStatus === 'OPEN')
        ? OPEN_POLL_MS
        : CLOSED_POLL_MS,
  });
}
