/**
 * 토론 핫 종목 (서버 컴포넌트)
 *
 * 최근 N시간 동안 토론글 수와 좋아요 합계를 가중 합산해 순위를 매깁니다.
 * (RANKING.TRENDING_WINDOW_HOURS 시간 윈도우)
 *
 * 본문 틀은 PageShell·PageHeader, 표는 RankingTable(카드 한 장 안의 행).
 */

import { PageShell, PageHeader } from '@/components/layout/PageShell';
import RankingTable from '@/components/stock/RankingTable';
import { getTrendingRanking } from '@/lib/rankings';
import { RANKING } from '@/lib/constants';

export const metadata = { title: '토론 핫 종목' };
export const revalidate = 60;

export default async function TrendingRankingPage() {
  const rows = await getTrendingRanking();

  return (
    <PageShell>
      <PageHeader
        title="토론 핫 종목"
        description={`최근 ${RANKING.TRENDING_WINDOW_HOURS}시간 토론글 수 + 좋아요 가중치 기준.`}
      />

      <RankingTable
        rows={rows}
        metricHeader="글 수"
        emptyMessage={`최근 ${RANKING.TRENDING_WINDOW_HOURS}시간 동안 작성된 글이 없습니다.`}
      />
    </PageShell>
  );
}
