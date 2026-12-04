'use client';

/**
 * IndexTicker
 *
 * 헤더에 놓는 지수 띠입니다(코스피·코스닥 현재 값과 등락률. 모바일은 코스피200·달러/원까지). 누르면 지수 페이지로 갑니다.
 * 데이터는 `useMarketOverview`가 폴링하고, 받기 전에는 같은 폭의 자리표시자를 그립니다.
 */

import Link from 'next/link';
import { useMarketOverview } from '@/hooks/useMarketOverview';
import { formatNumber, formatPercent, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';

const TICKER_CODES = ['KOSPI', 'KOSDAQ'] as const;

type TickerItem = { key: string; href: string; name: string; value: number; changeRate: number };

/**
 * `extended`면 코스피200과 달러/원도 보인다(모바일 머리의 가로로 미는 줄).
 * 기본은 코스피·코스닥 둘(데스크톱 헤더).
 */
export default function IndexTicker({ className, extended = false }: { className?: string; extended?: boolean }) {
  const { data } = useMarketOverview();

  if (!data) {
    return (
      <div className={cn('flex items-center gap-4', className)} aria-hidden>
        {TICKER_CODES.map((code) => (
          <div key={code} className="h-4 w-28 shrink-0 animate-pulse rounded bg-muted" />
        ))}
      </div>
    );
  }

  const items: TickerItem[] = data.domestic
    .filter((d) => extended || (TICKER_CODES as readonly string[]).includes(d.code))
    .map((d) => ({
      key: d.code,
      href: `/indices?code=${d.code}`,
      name: d.name,
      value: d.value,
      changeRate: d.changeRate,
    }));
  if (extended && data.fx) {
    items.push({
      key: data.fx.code,
      href: '/indicators',
      name: data.fx.name,
      value: data.fx.value,
      changeRate: data.fx.changeRate,
    });
  }

  return (
    <div className={cn('flex items-center gap-4', className)}>
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          className="flex shrink-0 items-baseline gap-1.5 whitespace-nowrap text-xs transition-opacity hover:opacity-70"
        >
          <span className="font-medium text-muted-foreground">{item.name}</span>
          <span className="font-semibold tabular-nums text-foreground">{formatNumber(item.value, 2)}</span>
          <span className={cn('font-medium tabular-nums', toneClass(item.changeRate, 'text-muted-foreground'))}>
            {formatPercent(item.changeRate)}
          </span>
        </Link>
      ))}
    </div>
  );
}
