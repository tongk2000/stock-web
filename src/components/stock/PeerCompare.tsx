/**
 * PeerCompare
 *
 * 기업정보 탭 맨 아래의 "동일업종 비교": 같은 업종 종목(네이버 기준 6개 안팎)과 지금 종목을
 * 시가총액 순으로 한 카드 안의 행으로 놓습니다. 행은 그 종목 상세로 가는 링크이고,
 * 지금 종목은 링크 없이 옅게 강조합니다. 칸이 넓으면(@lg) 현재가·등락률·시가총액이 열이 됩니다.
 *
 * 데이터는 요약 패널과 같은 `useStockSummary` 쿼리(`/api/stocks/[code]/summary`)라 요청이 늘지 않습니다.
 */

'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';
import { formatKRWCompact, formatNumber, formatPercent, toneClass } from '@/lib/format';
import type { PeerStock, StockSummary } from '@/lib/stock-summary';
import { useStockSummary } from '@/hooks/useStockSummary';
import { Card, SectionHeader } from '@/components/ui/card';

/** 넓은 칸의 열: 종목 | 현재가 | 등락률 | 시가총액 */
const WIDE_COLS = '@lg:grid-cols-[minmax(0,1fr)_6.5rem_5rem_6.5rem]';
const ROW = cn('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2.5', WIDE_COLS);

/** 지금 종목을 같은 모양으로 만들어 시가총액 순으로 끼운다(시총을 모르면 맨 위) */
function withSelf(s: StockSummary): (PeerStock & { self?: boolean })[] {
  const self = {
    code: s.code,
    name: s.name || s.code,
    market: '',
    price: s.price,
    change: s.change,
    changeRate: s.changeRate,
    marketCap: s.marketCap,
    self: true,
  };
  const rows = [...s.peers].sort((a, b) => (b.marketCap ?? -1) - (a.marketCap ?? -1));
  if (self.marketCap == null) return [self, ...rows];
  const idx = rows.findIndex((p) => (p.marketCap ?? -1) < self.marketCap!);
  return idx === -1 ? [...rows, self] : [...rows.slice(0, idx), self, ...rows.slice(idx)];
}

function PeerRow({ peer }: { peer: PeerStock & { self?: boolean } }) {
  const body = (
    <>
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 truncate text-sm font-medium text-foreground">
          <span className="truncate">{peer.name}</span>
          {peer.self && (
            <span className="shrink-0 rounded-md bg-primary/10 px-1.5 text-[11px] font-medium leading-5 text-primary">
              현재 종목
            </span>
          )}
        </p>
        <p className="mt-0.5 truncate text-xs tabular-nums text-muted-foreground">
          {peer.code}
          {peer.market && ` · ${peer.market}`}
          {/* 좁은 칸에서는 시가총액을 둘째 줄에 */}
          <span className="@lg:hidden"> · 시총 {formatKRWCompact(peer.marketCap)}</span>
        </p>
      </div>

      {/* 좁은 칸: 현재가와 등락률을 오른쪽에 두 줄로 */}
      <div className="text-right @lg:hidden">
        <p className={cn('text-sm font-semibold tabular-nums', toneClass(peer.change))}>
          {formatNumber(peer.price)}
        </p>
        <p className={cn('mt-0.5 text-xs tabular-nums', toneClass(peer.changeRate, 'text-muted-foreground'))}>
          {formatPercent(peer.changeRate)}
        </p>
      </div>

      {/* 넓은 칸: 열마다 */}
      <p className={cn('hidden text-right text-sm font-semibold tabular-nums @lg:block', toneClass(peer.change))}>
        {formatNumber(peer.price)}
      </p>
      <p className={cn('hidden text-right text-sm tabular-nums @lg:block', toneClass(peer.changeRate, 'text-muted-foreground'))}>
        {formatPercent(peer.changeRate)}
      </p>
      <p className="hidden text-right text-sm tabular-nums text-muted-foreground @lg:block">
        {formatKRWCompact(peer.marketCap)}
      </p>
    </>
  );

  if (peer.self) return <div className={cn(ROW, 'bg-muted/50')}>{body}</div>;
  return (
    <Link href={`/stocks/${peer.code}`} className={cn(ROW, 'transition-colors hover:bg-accent/60')}>
      {body}
    </Link>
  );
}

export default function PeerCompare({ code }: { code: string }) {
  const { data, isPending, isError } = useStockSummary(code);

  // 같은 업종 종목이 없거나(일부 종목) 불러오지 못하면 구역을 숨긴다
  if (!isPending && (isError || !data || data.peers.length === 0)) return null;

  return (
    <section>
      <SectionHeader title="동일업종 비교" description="네이버 업종 분류 기준" />
      <Card className="@container overflow-hidden">
        {isPending || !data ? (
          <div aria-hidden className="divide-y divide-border/70">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="px-4 py-2.5">
                <div className="h-[38px] animate-pulse rounded-md bg-muted/70" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div
              className={cn(
                ROW,
                'hidden border-b border-border bg-muted/50 py-2 text-xs font-medium text-muted-foreground @lg:grid',
              )}
            >
              <span>종목</span>
              <span className="text-right">현재가</span>
              <span className="text-right">등락률</span>
              <span className="text-right">시가총액</span>
            </div>
            <div className="divide-y divide-border/70">
              {withSelf(data).map((p) => (
                <PeerRow key={p.code} peer={p} />
              ))}
            </div>
          </>
        )}
      </Card>
    </section>
  );
}
