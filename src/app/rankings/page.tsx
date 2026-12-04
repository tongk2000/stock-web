/**
 * 랭킹 허브 (서버 컴포넌트)
 *
 * 4개 대표 랭킹의 미리보기를 구역별로 보여줍니다(홈의 랭킹 미리보기와 같은 모양).
 *   - 거래대금 TOP
 *   - 등락률 TOP (상승)
 *   - 토론 핫 종목
 *   - 시가총액 TOP
 *
 * 각 구역 제목 오른쪽의 '더 보기' 링크로 상세 페이지로 이동합니다.
 * 2열 배치는 lg부터(사이드바가 폭을 차지해 sm에서는 칸이 좁다).
 */

import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { SectionHeader } from '@/components/ui/card';
import RankingTable from '@/components/stock/RankingTable';
import {
  getMoversRanking,
  getTrendingRanking,
  getValuationRanking,
  getVolumeRanking,
} from '@/lib/rankings';
import { RANKING } from '@/lib/constants';

export const metadata = { title: '랭킹' };
export const revalidate = 60; // 1분 캐시

export default async function RankingsHubPage() {
  const previewSize = RANKING.HUB_PREVIEW_SIZE;
  const [volume, gainers, trending, marketCap] = await Promise.all([
    getVolumeRanking('value', previewSize),
    getMoversRanking('gainers', previewSize),
    getTrendingRanking(previewSize),
    getValuationRanking('market_cap', previewSize),
  ]);

  return (
    <PageShell>
      <PageHeader title="랭킹" />

      <div className="grid gap-x-4 gap-y-8 lg:grid-cols-2">
        <HubCard
          href="/rankings/volume"
          title="거래대금 TOP"
          metricHeader="거래대금"
          rows={volume}
        />
        <HubCard
          href="/rankings/movers"
          title="등락률 TOP"
          metricHeader="등락률"
          rows={gainers}
        />
        <HubCard
          href="/rankings/trending"
          title="토론 핫 종목"
          metricHeader={`최근 ${RANKING.TRENDING_WINDOW_HOURS}h 글`}
          rows={trending}
        />
        <HubCard
          href="/rankings/valuation"
          title="시가총액 TOP"
          metricHeader="시총"
          rows={marketCap}
        />
      </div>
    </PageShell>
  );
}

function HubCard({
  href,
  title,
  metricHeader,
  rows,
}: {
  href: string;
  title: string;
  metricHeader: string;
  rows: Awaited<ReturnType<typeof getVolumeRanking>>;
}) {
  return (
    <section>
      <SectionHeader title={title} href={href} />
      <RankingTable rows={rows} metricHeader={metricHeader} />
    </section>
  );
}
