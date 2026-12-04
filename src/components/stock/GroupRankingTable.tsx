/**
 * GroupRankingTable
 *
 * 업종·테마 랭킹 목록 표(순위 | 이름 | 종목 수 | 상승·하락 | 등락률).
 * 서버 페이지가 그대로 import하도록 'use client' 없이 둔다.
 *
 * 칸 폭에 따라 모양이 바뀐다(컨테이너 쿼리, 섹터 표와 같은 틀):
 *   - 넓은 칸(@2xl): 종목 수·상승/하락이 각자 열
 *   - 좁은 칸: 이름 아래 한 줄로 내려간다
 *
 * 행 클릭 시 `${basePath}/${no}`로 이동. 순위는 받은 순서(index)다.
 */

import Link from 'next/link';
import { Card, EmptyState } from '@/components/ui/card';
import { formatPercent, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { StockGroup } from '@/lib/naver-stocks';

interface Props {
  rows: StockGroup[];
  basePath: '/industries' | '/themes';
  nameHeader: '업종' | '테마';
  emptyMessage?: string;
  /** 첫 행의 순위(쪽을 나눌 때 2쪽은 51부터). 기본 1 */
  startRank?: number;
}

// 좁을 때는 순위·이름·등락률 세 칸, 넓을 때는 종목 수·상승/하락 열 포함
const ROW_GRID =
  'grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 @2xl:[grid-template-columns:1.75rem_minmax(0,1fr)_5rem_7rem_6.5rem] @2xl:gap-x-4';

export default function GroupRankingTable({
  rows,
  basePath,
  nameHeader,
  emptyMessage = '데이터가 없습니다.',
  startRank = 1,
}: Props) {
  if (rows.length === 0) {
    return (
      <Card>
        <EmptyState>{emptyMessage}</EmptyState>
      </Card>
    );
  }

  return (
    <div className="@container">
      <Card className="overflow-hidden">
        <div
          className={cn(
            ROW_GRID,
            'border-b border-border bg-muted/50 py-2 text-xs font-medium text-muted-foreground',
          )}
        >
          <span className="text-center">#</span>
          <span>{nameHeader}</span>
          <span className="hidden text-right @2xl:block">종목</span>
          <span className="hidden text-right @2xl:block">상승·하락</span>
          <span className="text-right">등락률</span>
        </div>

        <ul className="divide-y divide-border/70">
          {rows.map((g, idx) => (
            <li key={g.no}>
              <Link
                href={`${basePath}/${g.no}`}
                className={cn(ROW_GRID, 'py-2.5 transition-colors hover:bg-accent/60')}
              >
                <span
                  className={cn(
                    'text-center text-sm tabular-nums',
                    startRank + idx <= 3 ? 'font-bold text-primary' : 'font-medium text-muted-foreground',
                  )}
                >
                  {startRank + idx}
                </span>

                <div className="min-w-0">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {g.name}
                  </span>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-xs text-muted-foreground @2xl:hidden">
                    <span>
                      종목 <span className="tabular-nums text-foreground/80">{g.total}</span>
                    </span>
                    <span className="tabular-nums">
                      <span className="text-up">▲{g.up}</span>
                      <span className="mx-1 opacity-40">·</span>
                      <span className="text-down">▼{g.down}</span>
                    </span>
                  </div>
                </div>

                <span className="hidden text-right text-sm tabular-nums text-foreground/80 @2xl:block">
                  {g.total}
                </span>
                <span className="hidden text-right text-sm tabular-nums @2xl:block">
                  <span className="text-up">▲{g.up}</span>
                  <span className="mx-1 opacity-40">·</span>
                  <span className="text-down">▼{g.down}</span>
                </span>

                <span
                  className={cn(
                    'text-right text-sm font-semibold tabular-nums',
                    toneClass(g.changeRate),
                  )}
                >
                  {formatPercent(g.changeRate)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
