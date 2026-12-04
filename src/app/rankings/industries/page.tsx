/**
 * 업종 랭킹 (서버 컴포넌트)
 *
 * 네이버 증권 업종 분류(79개) 기준, 장중 실시간 평균 등락률.
 * 탭: gainers(상승률순, 기본) / losers(하락률순). 행을 누르면 `/rankings/industries/[no]`.
 */

import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { Card, EmptyState } from '@/components/ui/card';
import GroupRankingTable from '@/components/stock/GroupRankingTable';
import RankingTabs from '@/components/stock/RankingTabs';
import { fetchStockGroups } from '@/lib/naver-stocks';

export const metadata = { title: '업종 랭킹' };
export const revalidate = 60;

type Tab = 'gainers' | 'losers';

const TABS: { value: Tab; label: string }[] = [
  { value: 'gainers', label: '상승률' },
  { value: 'losers', label: '하락률' },
];

export default async function IndustriesRankingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const current: Tab = tab === 'losers' ? 'losers' : 'gainers';
  const groups = await fetchStockGroups('industry');
  // fetchStockGroups는 등락률 내림차순이다. 하락률순은 뒤집는다.
  const rows = groups ? (current === 'losers' ? [...groups].reverse() : groups) : null;

  return (
    <PageShell>
      <PageHeader
        title="업종"
        description="네이버 증권 업종 분류 기준, 장중 실시간 평균 등락률. 업종을 누르면 소속 종목을 볼 수 있습니다."
      />

      <RankingTabs basePath="/rankings/industries" current={current} tabs={TABS} />

      {rows === null ? (
        <Card>
          <EmptyState>업종 데이터를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.</EmptyState>
        </Card>
      ) : (
        <GroupRankingTable
          rows={rows}
          basePath="/rankings/industries"
          nameHeader="업종"
          emptyMessage="업종 데이터가 없습니다."
        />
      )}
    </PageShell>
  );
}
