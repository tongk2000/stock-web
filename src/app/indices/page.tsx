/**
 * 지수 페이지 (서버 컴포넌트)
 *
 * URL: /indices?code=KOSPI|KOSDAQ|KPI200 (기본 KOSPI)
 *
 * 국내 지수의 현재 값·캔들 차트·시세 요약·투자자별 순매수·등락 종목 수와
 * 해외 지수·환율을 보입니다. 서버에서 시장 요약을 한 번 읽어 `IndexDashboard`에 넘기고,
 * 이후 갱신과 차트 데이터는 클라이언트가 가져옵니다.
 */

import type { Metadata } from 'next';
import IndexDashboard from '@/components/market/IndexDashboard';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import {
  INDEX_LABELS,
  fetchMarketOverview,
  isDomesticIndexCode,
  type DomesticIndexCode,
} from '@/lib/market-index';

interface Props {
  searchParams: Promise<{ code?: string }>;
}

function resolveCode(raw: string | undefined): DomesticIndexCode {
  const code = (raw ?? '').toUpperCase();
  return isDomesticIndexCode(code) ? code : 'KOSPI';
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const code = resolveCode((await searchParams).code);
  return {
    title: `${INDEX_LABELS[code]} 지수`,
    description: '코스피·코스닥·코스피200 지수의 시세, 차트, 투자자별 순매수와 해외 지수·환율',
  };
}

export default async function IndicesPage({ searchParams }: Props) {
  const code = resolveCode((await searchParams).code);
  const overview = await fetchMarketOverview();

  return (
    <PageShell>
      <PageHeader title="지수" description="국내 주요 지수의 시세와 수급, 해외 지수·환율" />
      <IndexDashboard code={code} initial={overview.domestic.length > 0 ? overview : undefined} />
    </PageShell>
  );
}
