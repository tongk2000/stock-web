/** 시장지표(`/api/market/indicators`)를 TanStack Query로 읽고 1분마다 다시 받는 훅. */
'use client';

import { useQuery } from '@tanstack/react-query';
import type { MarketIndicators } from '@/lib/market-indicators';

/** 다시 받는 주기. 서버 캐시(60초)와 맞춘다 */
const POLL_MS = 60_000;

async function fetchIndicators(): Promise<MarketIndicators> {
  const res = await fetch('/api/market/indicators');
  if (!res.ok) throw new Error(`market indicators ${res.status}`);
  return res.json();
}

/**
 * 시장지표(`/api/market/indicators`)를 읽고 1분마다 다시 받습니다.
 * 시장지표 페이지와 홈 요약 줄이 같은 쿼리 키를 써서 요청이 하나로 합쳐집니다.
 * `initial`은 서버 페이지가 미리 읽은 값(있으면 첫 화면부터 숫자가 보인다).
 */
export function useMarketIndicators(initial?: MarketIndicators) {
  return useQuery({
    queryKey: ['market-indicators'],
    queryFn: fetchIndicators,
    initialData: initial,
    initialDataUpdatedAt: initial ? new Date(initial.fetchedAt).getTime() : undefined,
    staleTime: POLL_MS,
    refetchInterval: POLL_MS,
  });
}
