/**
 * GET /api/market/indicators
 *
 * 시장지표: 환율, 금리, 원자재(에너지·금속), 해외 지수·변동성. 시장지표 페이지와 홈 요약 줄이 폴링합니다.
 * 하나도 받지 못하면 502.
 */

import { NextResponse } from 'next/server';
import { fetchMarketIndicators } from '@/lib/market-indicators';

export async function GET() {
  const indicators = await fetchMarketIndicators();
  if (indicators.groups.length === 0) {
    return NextResponse.json({ error: 'upstream failed' }, { status: 502 });
  }
  return NextResponse.json(indicators, {
    headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' },
  });
}
