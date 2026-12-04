'use client';

/**
 * MarketBoard
 *
 * 홈의 시장 지수 구역입니다. 코스피·코스닥은 큰 카드(현재 값, 등락, 장중 추이,
 * 등락 종목 수, 투자자별 순매수), 코스피200·해외 지수는 작은 타일 한 줄로 보입니다.
 * 서버가 읽은 `initial`로 먼저 그리고 `useMarketOverview`가 이어서 폴링합니다.
 */

import Link from 'next/link';
import { useMarketOverview } from '@/hooks/useMarketOverview';
import type { DomesticIndex, IndexQuote, MarketOverview } from '@/lib/market-index';
import { formatNumber, formatPercent, formatSigned, toneClass } from '@/lib/format';
import { Card, EmptyState, cardClass } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import Sparkline from './Sparkline';
import { BreadthBar, InvestorFlows, MarketStatus, QuoteTiles, quoteTilesRow } from './parts';

/** 큰 카드로 보이는 지수 */
const MAIN_CODES = ['KOSPI', 'KOSDAQ'];

export default function MarketBoard({ initial }: { initial?: MarketOverview }) {
  const { data, isPending } = useMarketOverview(initial);

  if (!data) {
    return isPending ? (
      <MarketBoardSkeleton />
    ) : (
      <Card>
        <EmptyState>지수 정보를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.</EmptyState>
      </Card>
    );
  }

  const main = data.domestic.filter((d) => MAIN_CODES.includes(d.code));
  // 환율은 바로 아래 시장지표 줄에 있어 여기서는 뺀다
  const tiles: IndexQuote[] = [
    ...data.domestic.filter((d) => !MAIN_CODES.includes(d.code)),
    ...data.world,
  ];

  return (
    <div className="@container space-y-2">
      <div className="grid gap-2 @2xl:grid-cols-2">
        {main.map((idx) => (
          <IndexCard key={idx.code} index={idx} />
        ))}
      </div>
      <QuoteTiles quotes={tiles} columns={4} />
    </div>
  );
}

function IndexCard({ index }: { index: DomesticIndex }) {
  const tone = toneClass(index.change, 'text-muted-foreground');
  return (
    <Link
      href={`/indices?code=${index.code}`}
      className={cn(cardClass, 'block p-4 transition-colors hover:border-foreground/20')}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">{index.name}</span>
            <MarketStatus status={index.marketStatus} tradedAt={index.tradedAt} />
          </div>
          <p className="mt-2 whitespace-nowrap text-[26px] font-bold leading-none tracking-tight tabular-nums text-foreground">
            {formatNumber(index.value, 2)}
          </p>
          <p className={cn('mt-2 whitespace-nowrap text-sm font-medium tabular-nums', tone)}>
            {formatSigned(index.change, 2)} ({formatPercent(index.changeRate)})
          </p>
        </div>
        <Sparkline
          points={index.intraday}
          baseline={index.prevClose}
          className={cn('h-16 min-w-0 max-w-56 flex-1', tone)}
        />
      </div>

      {(index.breadth || index.investors) && (
        <div className="mt-4 space-y-3 border-t border-border pt-3">
          {index.breadth && <BreadthBar breadth={index.breadth} />}
          {index.investors && <InvestorFlows flow={index.investors} />}
        </div>
      )}
    </Link>
  );
}

/** 데이터가 오기 전 자리. 카드 높이를 맞춰 화면이 밀리지 않게 한다 */
export function MarketBoardSkeleton() {
  return (
    <div className="@container space-y-2" aria-hidden>
      <div className="grid gap-2 @2xl:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className={cn(cardClass, 'h-[190px] animate-pulse bg-muted/50')} />
        ))}
      </div>
      <div className={cn(quoteTilesRow, '@3xl:grid-cols-4')}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={cn(cardClass, 'h-[82px] min-w-36 shrink-0 animate-pulse bg-muted/50 @3xl:min-w-0')} />
        ))}
      </div>
    </div>
  );
}
