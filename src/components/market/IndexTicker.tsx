'use client';

/**
 * IndexTicker
 *
 * 헤더에 놓는 지수 띠입니다(코스피·코스닥 현재 값과 등락률). 누르면 지수 페이지로 갑니다.
 * 데이터는 `useMarketOverview`가 폴링하고, 받기 전에는 같은 폭의 자리표시자를 그립니다.
 */

import Link from 'next/link';
import { useMarketOverview } from '@/hooks/useMarketOverview';
import { formatNumber, formatPercent, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';

const TICKER_CODES = ['KOSPI', 'KOSDAQ'] as const;

export default function IndexTicker({ className }: { className?: string }) {
  const { data } = useMarketOverview();

  return (
    <div className={cn('flex items-center gap-4', className)}>
      {TICKER_CODES.map((code) => {
        const idx = data?.domestic.find((d) => d.code === code);
        if (!idx) {
          return (
            <div
              key={code}
              className="h-4 w-28 animate-pulse rounded bg-muted"
              aria-hidden
            />
          );
        }
        return (
          <Link
            key={code}
            href={`/indices?code=${code}`}
            className="flex items-baseline gap-1.5 whitespace-nowrap text-xs transition-opacity hover:opacity-70"
          >
            <span className="font-medium text-muted-foreground">{idx.name}</span>
            <span className="font-semibold tabular-nums text-foreground">
              {formatNumber(idx.value, 2)}
            </span>
            <span className={cn('font-medium tabular-nums', toneClass(idx.changeRate, 'text-muted-foreground'))}>
              {formatPercent(idx.changeRate)}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
