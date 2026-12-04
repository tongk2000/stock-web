/**
 * GET /api/stocks/[code]/summary
 *
 * 종목 상세 "투자 정보" 패널과 기업정보 탭의 동일업종 비교가 함께 쓰는 요약:
 * 현재가, 전일·시고저, 거래량·대금, 시가총액, 외인소진율, 52주 고저, PER·EPS·PBR·BPS·배당,
 * 증권사 컨센서스, 같은 업종 종목. 응답은 `{ data: StockSummary }`(`lib/stock-summary.ts`).
 */

import { NextResponse } from 'next/server';
import { isStockCode } from '@/lib/naver';
import { fetchStockSummary } from '@/lib/stock-summary';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;

  if (!isStockCode(code)) {
    return NextResponse.json({ error: 'invalid stock code' }, { status: 400 });
  }

  const data = await fetchStockSummary(code);
  if (!data) {
    return NextResponse.json({ error: 'upstream failed' }, { status: 502 });
  }

  return NextResponse.json(
    { data },
    // 여러 사람이 같이 폴링해도 CDN이 받아 주도록 짧게 캐시한다(장중 폴링 30초)
    { headers: { 'Cache-Control': 'public, s-maxage=20, stale-while-revalidate=40' } },
  );
}
