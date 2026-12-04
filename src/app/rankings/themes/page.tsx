/**
 * 테마 랭킹 (서버 컴포넌트)
 *
 * 네이버 증권 테마(265개쯤) 기준, 장중 실시간 평균 등락률.
 * 탭: gainers(상승률순, 기본) / losers(하락률순). 탭마다 상위 100개만 그린다.
 * 행을 누르면 `/rankings/themes/[no]`.
 */

import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { Card, EmptyState } from '@/components/ui/card';
import GroupRankingTable from '@/components/stock/GroupRankingTable';
import RankingTabs from '@/components/stock/RankingTabs';
import { fetchStockGroups } from '@/lib/naver-stocks';

export const metadata = { title: '테마 랭킹' };
export const revalidate = 60;

type Tab = 'gainers' | 'losers';

const TABS: { value: Tab; label: string }[] = [
  { value: 'gainers', label: '상승률' },
  { value: 'losers', label: '하락률' },
];

/** 한 번에 그리는 행 수 */
const LIMIT = 100;

export default async function ThemesRankingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const current: Tab = tab === 'losers' ? 'losers' : 'gainers';
  const groups = await fetchStockGroups('theme');
  // fetchStockGroups는 등락률 내림차순이다. 하락률순은 뒤집는다.
  const sorted = groups ? (current === 'losers' ? [...groups].reverse() : groups) : null;
  const rows = sorted ? sorted.slice(0, LIMIT) : null;

  return (
    <PageShell>
      <PageHeader
        title="테마"
        description="네이버 증권 테마 분류 기준, 장중 실시간 평균 등락률. 테마를 누르면 소속 종목과 편입 이유를 볼 수 있습니다."
      />

      <RankingTabs basePath="/rankings/themes" current={current} tabs={TABS} />

      {rows === null ? (
        <Card>
          <EmptyState>테마 데이터를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.</EmptyState>
        </Card>
      ) : (
        <>
          <GroupRankingTable
            rows={rows}
            basePath="/rankings/themes"
            nameHeader="테마"
            emptyMessage="테마 데이터가 없습니다."
          />
          {sorted && sorted.length > LIMIT && (
            <p className="mt-3 text-center text-xs text-muted-foreground">
              전체 <span className="tabular-nums">{sorted.length}</span>개 중 상위{' '}
              <span className="tabular-nums">{LIMIT}</span>개
            </p>
          )}
        </>
      )}
    </PageShell>
  );
}
