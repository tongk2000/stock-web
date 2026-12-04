/**
 * GET /api/market/indices
 *
 * 시장 요약: 국내 지수(코스피·코스닥·코스피200)의 시세·수급·등락 종목 수·장중 추이,
 * 해외 지수(다우·나스닥·S&P 500), 달러/원 환율. 헤더 지수 띠와 홈·지수 페이지가 폴링합니다.
 */

import { NextResponse } from 'next/server';
import { fetchMarketOverview } from '@/lib/market-index';

export async function GET() {
  const overview = await fetchMarketOverview();
  if (overview.domestic.length === 0) {
    return NextResponse.json({ error: 'upstream failed' }, { status: 502 });
  }
  return NextResponse.json(overview, {
    // 여러 탭이 같이 폴링해도 CDN이 받아 주도록 짧게 캐시한다
    headers: { 'Cache-Control': 'public, s-maxage=20, stale-while-revalidate=40' },
  });
}
