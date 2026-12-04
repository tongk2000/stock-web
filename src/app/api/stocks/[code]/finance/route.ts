/**
 * GET /api/stocks/[code]/finance?period=annual|quarter
 *
 * 종목 상세 "재무" 탭 — Naver 연간·분기 실적(매출·이익·비율·주당 지표)을
 * `{ data: { periods, rows } }`로 정규화해 응답합니다. 재무가 없는 종목(ETF 등)은 periods·rows가 빈 배열.
 */

import { NextResponse } from 'next/server';
import { isStockCode } from '@/lib/naver';
import { fetchFinance } from '@/lib/stock-finance';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;

  if (!isStockCode(code)) {
    return NextResponse.json({ error: 'invalid stock code' }, { status: 400 });
  }

  const period = new URL(request.url).searchParams.get('period') === 'quarter' ? 'quarter' : 'annual';

  const data = await fetchFinance(code, period);
  if (!data) {
    return NextResponse.json({ error: 'upstream failed' }, { status: 502 });
  }

  return NextResponse.json({ data });
}
