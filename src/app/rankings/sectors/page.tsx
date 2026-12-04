/**
 * 섹터 랭킹 (서버 컴포넌트)
 *
 * KRX 업종분류 기준으로 섹터별 등락/거래대금을 집계합니다.
 *
 * 탭:
 *   - weighted_change : 거래대금 가중 등락률 (기본) — 대형주 영향 반영
 *   - total_value     : 거래대금 합계          — 자금 쏠림 중심
 *
 * 각 행 클릭 시 `/rankings/sectors/[name]` 드릴다운으로 이동.
 *
 * 표는 `RankingTable`과 같은 모양으로 직접 그린다(칸 폭 기준 컨테이너 쿼리):
 *   - 넓은 칸(@2xl): 종목 수·상승/하락·보조 값이 각자 열
 *   - 좁은 칸: 섹터명 아래 한 줄로 내려간다
 */

import Link from 'next/link';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { Card, EmptyState } from '@/components/ui/card';
import RankingTabs from '@/components/stock/RankingTabs';
import { getSectorRanking, type SectorSort } from '@/lib/rankings';
import { formatKRWCompact, formatPercent, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';

export const metadata = { title: '섹터 랭킹' };
export const revalidate = 60;

const TABS: { value: SectorSort; label: string }[] = [
  { value: 'weighted_change', label: '가중 등락률' },
  { value: 'total_value', label: '거래대금' },
];

const VALID = new Set<SectorSort>(['weighted_change', 'total_value']);

// 좁을 때는 순위·섹터·메트릭 세 칸, 넓을 때는 보조 열(종목·상승/하락·보조 값) 포함
const ROW_GRID =
  'grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 @2xl:[grid-template-columns:1.75rem_minmax(0,1fr)_5rem_7rem_6.5rem_7rem] @2xl:gap-x-4';

export default async function SectorsRankingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const current: SectorSort = VALID.has(tab as SectorSort)
    ? (tab as SectorSort)
    : 'weighted_change';
  const rows = await getSectorRanking(current);

  const isWeighted = current === 'weighted_change';
  // 메트릭이 아닌 쪽 값이 보조 열이 된다
  const extraLabel = isWeighted ? '거래대금' : '가중등락';

  return (
    <PageShell>
      <PageHeader
        title="섹터 랭킹"
        description="KRX 업종분류 기준. 섹터를 누르면 소속 종목을 볼 수 있습니다."
      />

      <RankingTabs basePath="/rankings/sectors" current={current} tabs={TABS} />

      {rows.length === 0 ? (
        <Card>
          <EmptyState>섹터 데이터가 없습니다.</EmptyState>
        </Card>
      ) : (
        <div className="@container">
          <Card className="overflow-hidden">
            <div
              className={cn(
                ROW_GRID,
                'border-b border-border bg-muted/50 py-2 text-xs font-medium text-muted-foreground',
              )}
            >
              <span className="text-center">#</span>
              <span>섹터</span>
              <span className="hidden text-right @2xl:block">종목</span>
              <span className="hidden text-right @2xl:block">상승·하락</span>
              <span className="hidden text-right @2xl:block">{extraLabel}</span>
              <span className="text-right">{isWeighted ? '가중 등락률' : '거래대금'}</span>
            </div>

            <ul className="divide-y divide-border/70">
              {rows.map((r, idx) => {
                const primary = isWeighted
                  ? formatPercent(r.weighted_change)
                  : formatKRWCompact(r.total_value);
                const primaryTone = isWeighted ? toneClass(r.weighted_change) : 'text-foreground';
                const extra = isWeighted
                  ? formatKRWCompact(r.total_value)
                  : formatPercent(r.weighted_change);
                const extraTone = isWeighted
                  ? 'text-foreground/80'
                  : toneClass(r.weighted_change, 'text-foreground/80');

                return (
                  <li key={r.sector}>
                    <Link
                      href={`/rankings/sectors/${encodeURIComponent(r.sector)}`}
                      className={cn(ROW_GRID, 'py-2.5 transition-colors hover:bg-accent/60')}
                    >
                      <span
                        className={cn(
                          'text-center text-sm tabular-nums',
                          idx < 3 ? 'font-bold text-primary' : 'font-medium text-muted-foreground',
                        )}
                      >
                        {idx + 1}
                      </span>

                      <div className="min-w-0">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {r.sector}
                        </span>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-xs text-muted-foreground @2xl:hidden">
                          <span>
                            종목{' '}
                            <span className="tabular-nums text-foreground/80">{r.stock_count}</span>
                          </span>
                          <span className="tabular-nums">
                            <span className="text-up">▲{r.up_count}</span>
                            <span className="mx-1 opacity-40">·</span>
                            <span className="text-down">▼{r.down_count}</span>
                          </span>
                          <span>
                            {extraLabel}{' '}
                            <span className={cn('tabular-nums', extraTone)}>{extra}</span>
                          </span>
                        </div>
                      </div>

                      <span className="hidden text-right text-sm tabular-nums text-foreground/80 @2xl:block">
                        {r.stock_count}
                      </span>
                      <span className="hidden text-right text-sm tabular-nums @2xl:block">
                        <span className="text-up">▲{r.up_count}</span>
                        <span className="mx-1 opacity-40">·</span>
                        <span className="text-down">▼{r.down_count}</span>
                      </span>
                      <span
                        className={cn('hidden text-right text-sm tabular-nums @2xl:block', extraTone)}
                      >
                        {extra}
                      </span>

                      <span
                        className={cn(
                          'text-right text-sm font-semibold tabular-nums',
                          primaryTone,
                        )}
                      >
                        {primary}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}
    </PageShell>
  );
}
