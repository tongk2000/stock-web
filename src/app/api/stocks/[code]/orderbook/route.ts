/**
 * GET /api/stocks/[code]/orderbook
 *
 * 종목 상세 "시세" 탭의 호가: 매도·매수 5단계(가격이 비싼 것부터), 총 잔량, 전일 종가.
 * 응답은 `{ data: OrderBook }`(`lib/stock-summary.ts`). 네이버 호가는 지연 시세다.
 */

import { NextResponse } from 'next/server';
import { isStockCode } from '@/lib/naver';
import { fetchOrderBook } from '@/lib/stock-summary';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;

  if (!isStockCode(code)) {
    return NextResponse.json({ error: 'invalid stock code' }, { status: 400 });
  }

  const data = await fetchOrderBook(code);
  if (!data) {
    return NextResponse.json({ error: 'upstream failed' }, { status: 502 });
  }

  return NextResponse.json(
    { data },
    // 장중 폴링(15초)보다 짧게 CDN에 맡긴다
    { headers: { 'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=20' } },
  );
}
