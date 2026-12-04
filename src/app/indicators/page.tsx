/**
 * 시장지표 페이지 (서버 컴포넌트)
 *
 * URL: /indicators
 *
 * 환율, 금리, 원자재(에너지·금속), 해외 지수·변동성을 묶음별 표로 보입니다.
 * 서버에서 한 번 읽어 `IndicatorBoard`에 넘기고, 이후 갱신은 클라이언트가 1분마다 합니다.
 */

import type { Metadata } from 'next';
import IndicatorBoard from '@/components/market/IndicatorBoard';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { fetchMarketIndicators } from '@/lib/market-indicators';

export const metadata: Metadata = {
  title: '시장지표',
  description: '원/달러 등 환율, 한국·미국 국채 금리, 유가·금 시세, 해외 주요 지수와 VIX',
};

export default async function IndicatorsPage() {
  const indicators = await fetchMarketIndicators();

  return (
    <PageShell>
      <PageHeader title="시장지표" description="환율, 금리, 원자재, 해외 지수" />
      <IndicatorBoard initial={indicators.groups.length > 0 ? indicators : undefined} />
    </PageShell>
  );
}
