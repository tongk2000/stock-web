'use client';

/**
 * IndexDashboard
 *
 * 지수 페이지(/indices) 본문입니다. 위에서 지수를 고르고(코스피·코스닥·코스피200, `?code=` 링크),
 * 고른 지수의 현재 값·차트·시세 요약·투자자별 순매수·등락 종목 수를 보입니다.
 * 아래에는 해외 지수와 환율을 둡니다. 숫자는 `useMarketOverview`가 폴링합니다.
 */

import Link from 'next/link';
import { useMarketOverview } from '@/hooks/useMarketOverview';
import type { DomesticIndex, DomesticIndexCode, InvestorFlow, MarketOverview } from '@/lib/market-index';
import {
  formatKRWCompact,
  formatNumber,
  formatPercent,
  formatSigned,
  toneClass,
} from '@/lib/format';
import { Card, EmptyState, SectionHeader, cardClass } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import IndexChart from './IndexChart';
import { BreadthBar, MarketStatus, QuoteTiles } from './parts';

export default function IndexDashboard({
  code,
  initial,
}: {
  code: DomesticIndexCode;
  initial?: MarketOverview;
}) {
  const { data, isPending } = useMarketOverview(initial);

  if (!data) {
    return (
      <Card>
        <EmptyState>
          {isPending ? '지수 정보를 불러오는 중입니다.' : '지수 정보를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.'}
        </EmptyState>
      </Card>
    );
  }

  const current = data.domestic.find((d) => d.code === code);
  const others = [...data.world, ...(data.fx ? [data.fx] : [])];

  return (
    <div className="space-y-8">
      <div className="@container space-y-2">
        {/* 지수 고르기 */}
        <div className="grid grid-cols-3 gap-2">
          {data.domestic.map((idx) => (
            <IndexSelector key={idx.code} index={idx} active={idx.code === code} />
          ))}
        </div>

        {current ? (
          <>
            <Card className="p-3 sm:p-4">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 px-1">
                <div>
                  <h2 className="mb-2 text-sm font-semibold text-foreground">{current.name}</h2>
                  <p className="text-[28px] font-bold leading-none tracking-tight tabular-nums text-foreground sm:text-3xl">
                    {formatNumber(current.value, 2)}
                  </p>
                  <p
                    className={cn(
                      'mt-2 text-sm font-medium tabular-nums',
                      toneClass(current.change, 'text-muted-foreground'),
                    )}
                  >
                    {formatSigned(current.change, 2)} ({formatPercent(current.changeRate)})
                  </p>
                </div>
                <MarketStatus status={current.marketStatus} tradedAt={current.tradedAt} />
              </div>
              <IndexChart code={code} live={current} />
            </Card>

            <div className="grid gap-2 @3xl:grid-cols-2">
              <Card className="p-4">
                <h2 className="mb-3 text-sm font-semibold text-foreground">시세</h2>
                <QuoteSummary index={current} />
              </Card>
              <Card className="space-y-5 p-4">
                {current.investors && (
                  <div>
                    <h2 className="mb-3 text-sm font-semibold text-foreground">
                      투자자별 순매수
                      <span className="ml-1.5 text-xs font-normal text-muted-foreground">억원</span>
                    </h2>
                    <InvestorBars flow={current.investors} />
                  </div>
                )}
                {current.breadth && (
                  <div>
                    <h2 className="mb-3 text-sm font-semibold text-foreground">
                      등락 종목
                      {(current.breadth.upperLimit > 0 || current.breadth.lowerLimit > 0) && (
                        <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                          상한가 {current.breadth.upperLimit} · 하한가 {current.breadth.lowerLimit}
                        </span>
                      )}
                    </h2>
                    <BreadthBar breadth={current.breadth} />
                  </div>
                )}
              </Card>
            </div>
          </>
        ) : (
          <Card>
            <EmptyState>이 지수의 정보를 불러오지 못했습니다.</EmptyState>
          </Card>
        )}
      </div>

      {others.length > 0 && (
        <section>
          <SectionHeader title="해외 지수 · 환율" description="해외 지수는 직전 거래일 종가 기준" />
          <QuoteTiles quotes={others} columns={4} />
        </section>
      )}
    </div>
  );
}

/** 지수 고르기 칸. 고른 칸은 파란 테두리 */
function IndexSelector({ index, active }: { index: DomesticIndex; active: boolean }) {
  return (
    <Link
      href={`/indices?code=${index.code}`}
      scroll={false}
      aria-current={active ? 'page' : undefined}
      className={cn(
        cardClass,
        'block px-3 py-2.5 transition-colors sm:px-4 sm:py-3',
        active ? 'border-primary ring-1 ring-primary' : 'hover:border-foreground/20',
      )}
    >
      <p className={cn('truncate text-xs font-semibold sm:text-sm', active ? 'text-primary' : 'text-muted-foreground')}>
        {index.name}
      </p>
      <p className="mt-1 truncate text-sm font-semibold tabular-nums text-foreground sm:text-lg">
        {formatNumber(index.value, 2)}
      </p>
      <p className={cn('truncate text-xs font-medium tabular-nums', toneClass(index.changeRate, 'text-muted-foreground'))}>
        {formatPercent(index.changeRate)}
      </p>
    </Link>
  );
}

/** 전일·시고저·거래량·대금·52주 요약 */
function QuoteSummary({ index }: { index: DomesticIndex }) {
  const prev = index.prevClose;
  // 시·고·저는 전일 종가와 견줘 색을 준다
  const vsPrev = (v: number | null) => (v == null || prev == null ? 'text-foreground' : toneClass(v - prev));
  const items: { label: string; value: string; className?: string }[] = [
    { label: '전일', value: formatNumber(index.prevClose, 2) },
    { label: '시가', value: formatNumber(index.open, 2), className: vsPrev(index.open) },
    { label: '고가', value: formatNumber(index.high, 2), className: vsPrev(index.high) },
    { label: '저가', value: formatNumber(index.low, 2), className: vsPrev(index.low) },
    { label: '거래량', value: index.volume == null ? '-' : `${formatNumber(index.volume)}천주` },
    { label: '거래대금', value: formatKRWCompact(index.tradingValue) },
    { label: '52주 최고', value: formatNumber(index.high52w, 2) },
    { label: '52주 최저', value: formatNumber(index.low52w, 2) },
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 text-sm">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-baseline justify-between gap-2 border-b border-border/70 py-2 [&:nth-last-child(-n+2)]:border-b-0"
        >
          <dt className="shrink-0 text-muted-foreground">{item.label}</dt>
          <dd className={cn('truncate font-medium tabular-nums', item.className ?? 'text-foreground')}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const INVESTOR_ROWS: { key: keyof InvestorFlow; label: string }[] = [
  { key: 'individual', label: '개인' },
  { key: 'foreign', label: '외국인' },
  { key: 'institution', label: '기관' },
];

/** 순매수 막대. 가운데 0에서 매수는 오른쪽(빨강), 매도는 왼쪽(파랑)으로 뻗는다 */
function InvestorBars({ flow }: { flow: InvestorFlow }) {
  const max = Math.max(...INVESTOR_ROWS.map((r) => Math.abs(flow[r.key])), 1);
  return (
    <div className="space-y-2.5">
      {INVESTOR_ROWS.map(({ key, label }) => {
        const v = flow[key];
        const width = `${(Math.abs(v) / max) * 50}%`;
        return (
          <div key={key} className="grid grid-cols-[3rem_minmax(0,1fr)_5rem] items-center gap-2 text-sm">
            <span className="text-muted-foreground">{label}</span>
            <div className="relative h-2 rounded-full bg-muted">
              <div className="absolute inset-y-0 left-1/2 w-px bg-border" />
              <div
                className={cn('absolute inset-y-0 rounded-full', v >= 0 ? 'left-1/2 bg-up' : 'right-1/2 bg-down')}
                style={{ width }}
              />
            </div>
            <span className={cn('text-right font-medium tabular-nums', toneClass(v))}>
              {formatSigned(v)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
