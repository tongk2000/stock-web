/**
 * GET /api/stocks/[code]/research
 *
 * 종목 상세 "리서치" 탭 — Naver 증권사 종목 리포트 최근 20건을 `{ data: [...] }`로 응답합니다.
 * 원문 주소는 화면이 `researchUrl(id)`로 만든다.
 */

import { NextResponse } from 'next/server';
import { isStockCode } from '@/lib/naver';
import { fetchResearch } from '@/lib/stock-finance';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;

  if (!isStockCode(code)) {
    return NextResponse.json({ error: 'invalid stock code' }, { status: 400 });
  }

  const data = await fetchResearch(code);
  if (!data) {
    return NextResponse.json({ error: 'upstream failed' }, { status: 502 });
  }

  return NextResponse.json({ data });
}
