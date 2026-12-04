'use client';

/**
 * IndicatorBoard
 *
 * 시장지표 페이지(/indicators) 본문입니다. 위에 대표 지표 요약 타일 줄,
 * 아래에 묶음(환율·금리·에너지·금속·미국 지수·아시아·유럽 지수)마다 카드 한 장의 표를 놓습니다.
 * 표는 이름 | 현재 값 | 전일 대비 | 등락률 | 기준 시각이고, 칸이 좁으면 기준 시각이 이름 아래로,
 * 등락률이 전일 대비 아래로 내려갑니다(컨테이너 쿼리). 숫자는 `useMarketIndicators`가 1분마다 갱신합니다.
 * 기준 시각은 각 시장의 현지 시각 그대로입니다.
 */

import { useMarketIndicators } from '@/hooks/useMarketIndicators';
import {
  formatTradedAt,
  pickSummary,
  type IndicatorGroup,
  type IndicatorQuote,
  type MarketIndicators,
} from '@/lib/market-indicators';
import { formatNumber, formatPercent, formatSigned, toneClass } from '@/lib/format';
import { Card, EmptyState, SectionHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { IndicatorTiles } from './IndicatorStrip';

/** 행 배치. 좁으면 이름 | 값 | 등락(두 줄), 넓으면(@lg) 다섯 칸 */
const ROW_GRID =
  'grid grid-cols-[minmax(0,1fr)_auto_5.5rem] items-center gap-x-3 px-4 @lg:grid-cols-[minmax(0,1fr)_6rem_5.5rem_4.5rem_4.5rem]';

/** 스켈레톤 묶음 수와 행 수 */
const SKELETON_GROUPS = 4;
const SKELETON_ROWS = 5;

export default function IndicatorBoard({ initial }: { initial?: MarketIndicators }) {
  const { data, isPending } = useMarketIndicators(initial);

  if (!data || data.groups.length === 0) {
    return isPending ? (
      <IndicatorBoardSkeleton />
    ) : (
      <Card>
        <EmptyState>시장지표를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.</EmptyState>
      </Card>
    );
  }

  const summary = pickSummary(data);

  return (
    <div className="@container space-y-8">
      {summary.length > 0 && <IndicatorTiles quotes={summary} />}

      <div className="grid gap-x-4 gap-y-8 @3xl:grid-cols-2">
        {data.groups.map((group) => (
          <GroupTable key={group.key} group={group} />
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        시세는 네이버 증권 기준이며 지연될 수 있습니다. 기준 시각은 각 시장의 현지 시각입니다.
        일본 엔은 100엔 기준입니다.
      </p>
    </div>
  );
}

/** 한 묶음의 표: 구역 제목 아래 카드 한 장 */
function GroupTable({ group }: { group: IndicatorGroup }) {
  return (
    <section>
      <SectionHeader title={group.title} />
      <Card className="@container overflow-hidden">
        <div
          className={cn(
            ROW_GRID,
            'hidden border-b border-border bg-muted/50 py-2 text-xs font-medium text-muted-foreground @lg:grid',
          )}
        >
          <span>지표</span>
          <span className="text-right">현재</span>
          <span className="text-right">전일 대비</span>
          <span className="text-right">등락률</span>
          <span className="text-right">기준</span>
        </div>
        <ul className="divide-y divide-border/70">
          {group.items.map((q) => (
            <IndicatorRow key={q.code} quote={q} />
          ))}
        </ul>
      </Card>
    </section>
  );
}

function IndicatorRow({ quote }: { quote: IndicatorQuote }) {
  const tone = toneClass(quote.changeRate, 'text-muted-foreground');
  const when = formatTradedAt(quote.tradedAt);
  return (
    <li className={cn(ROW_GRID, 'py-2.5')}>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">
          {quote.name}
          {quote.unit && <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">{quote.unit}</span>}
        </p>
        {when && <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground @lg:hidden">{when}</p>}
      </div>
      <span className="text-right text-sm font-semibold tabular-nums text-foreground">
        {formatNumber(quote.value, quote.digits)}
      </span>
      {/* 좁으면 두 줄로 쌓고, 넓으면 두 칸으로 풀어 격자에 얹는다 */}
      <div className="flex flex-col items-end @lg:contents">
        <span className={cn('text-xs font-medium tabular-nums @lg:text-sm', tone)}>
          {formatSigned(quote.change, quote.digits)}
        </span>
        <span className={cn('text-xs font-medium tabular-nums @lg:text-sm @lg:text-right', tone)}>
          {formatPercent(quote.changeRate)}
        </span>
      </div>
      <span className="hidden text-right text-xs tabular-nums text-muted-foreground @lg:block">{when}</span>
    </li>
  );
}

/** 불러오는 동안 보이는 자리표시 */
function IndicatorBoardSkeleton() {
  return (
    <div className="@container space-y-8" aria-busy="true" aria-label="시장지표를 불러오는 중입니다">
      <div className="grid grid-cols-2 gap-2 @3xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-[74px] animate-pulse rounded-xl border border-border bg-muted/50" />
        ))}
      </div>
      <div className="grid gap-x-4 gap-y-8 @3xl:grid-cols-2">
        {Array.from({ length: SKELETON_GROUPS }, (_, g) => (
          <div key={g}>
            <div className="mb-2.5 h-5 w-16 animate-pulse rounded-md bg-muted" />
            <Card className="divide-y divide-border/70">
              {Array.from({ length: SKELETON_ROWS }, (_, r) => (
                <div key={r} className="flex items-center justify-between px-4 py-3.5">
                  <div className="h-4 w-24 animate-pulse rounded-md bg-muted" />
                  <div className="h-4 w-20 animate-pulse rounded-md bg-muted" />
                </div>
              ))}
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}
