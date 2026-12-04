/**
 * GET /api/market/indices/[code]/candles
 *
 * 지수 일봉(최근 3년)을 차트용 `Candle[]`로 응답합니다. `code`는 KOSPI·KOSDAQ·KPI200.
 */

import { NextResponse } from 'next/server';
import { fetchIndexCandles, isDomesticIndexCode } from '@/lib/market-index';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;

  if (!isDomesticIndexCode(code)) {
    return NextResponse.json({ error: 'invalid index code' }, { status: 400 });
  }

  const data = await fetchIndexCandles(code);
  if (!data) {
    return NextResponse.json({ error: 'upstream failed' }, { status: 502 });
  }

  return NextResponse.json(
    { data },
    { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } },
  );
}
