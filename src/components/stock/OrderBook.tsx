/**
 * OrderBook
 *
 * 종목 상세 "시세" 탭의 호가 카드: 위에 매도 5단계(비싼 가격부터), 아래에 매수 5단계.
 * 가격은 전일 종가 대비 색과 등락률, 잔량은 숫자와 옅은 막대(매도 `bg-down`, 매수 `bg-up`).
 * 맨 아래에 총 매도·매수 잔량과 비율 막대. 네이버 호가는 지연 시세라 머리에 적는다.
 *
 * 데이터는 `useOrderBook`(`/api/stocks/[code]/orderbook`, 장중 15초 폴링).
 */

'use client';

import { cn } from '@/lib/utils';
import { formatNumber, formatPercent, toneClass } from '@/lib/format';
import type { OrderBook as OrderBookData, OrderBookLevel } from '@/lib/stock-summary';
import { useOrderBook } from '@/hooks/useStockSummary';
import { Card, EmptyState, SectionHeader } from '@/components/ui/card';

/** 호가 지연 안내. 네이버 비로그인 호가 기준 */
const DELAY_NOTE = '20분 지연';

/** 한 줄: 매도잔량 | 가격·등락률 | 매수잔량 */
const ROW = 'grid grid-cols-[minmax(0,1fr)_8.5rem_minmax(0,1fr)] items-stretch';

function LevelRow({
  level,
  side,
  maxQty,
  prevClose,
}: {
  level: OrderBookLevel;
  side: 'ask' | 'bid';
  maxQty: number;
  prevClose: number | null;
}) {
  const diff = prevClose != null ? level.price - prevClose : null;
  const rate = diff != null && prevClose ? (diff / prevClose) * 100 : null;
  const width = maxQty > 0 ? `${(level.quantity / maxQty) * 100}%` : '0%';

  const qtyCell = (
    <div className="relative flex items-center px-2 py-1.5">
      <div
        aria-hidden
        className={cn(
          'absolute inset-y-1',
          side === 'ask' ? 'right-0 rounded-l-sm bg-down/15' : 'left-0 rounded-r-sm bg-up/15',
        )}
        style={{ width }}
      />
      <span
        className={cn(
          'relative w-full text-xs tabular-nums text-foreground',
          side === 'ask' ? 'text-right' : 'text-left',
        )}
      >
        {formatNumber(level.quantity)}
      </span>
    </div>
  );

  return (
    <div className={ROW}>
      {side === 'ask' ? qtyCell : <div />}
      <div className="flex items-baseline justify-center gap-1.5 border-x border-border/70 px-1 py-1.5">
        <span className={cn('text-sm font-semibold tabular-nums', toneClass(diff))}>
          {formatNumber(level.price)}
        </span>
        <span className={cn('text-[11px] tabular-nums', toneClass(rate, 'text-muted-foreground'))}>
          {formatPercent(rate)}
        </span>
      </div>
      {side === 'bid' ? qtyCell : <div />}
    </div>
  );
}

function OrderBookBody({ book }: { book: OrderBookData }) {
  const maxQty = Math.max(0, ...book.asks.map((l) => l.quantity), ...book.bids.map((l) => l.quantity));
  const total = book.totalAsk + book.totalBid;
  const askShare = total > 0 ? (book.totalAsk / total) * 100 : 50;

  return (
    <Card className="overflow-hidden">
      <div className={cn(ROW, 'border-b border-border bg-muted/50 py-2 text-xs font-medium text-muted-foreground')}>
        <span className="px-2 text-right">매도잔량</span>
        <span className="text-center">호가</span>
        <span className="px-2">매수잔량</span>
      </div>
      <div className="divide-y divide-border/70">
        {book.asks.map((l) => (
          <LevelRow key={`a${l.price}`} level={l} side="ask" maxQty={maxQty} prevClose={book.prevClose} />
        ))}
      </div>
      {/* 매도·매수 경계 */}
      <div className="border-t-2 border-border" />
      <div className="divide-y divide-border/70">
        {book.bids.map((l) => (
          <LevelRow key={`b${l.price}`} level={l} side="bid" maxQty={maxQty} prevClose={book.prevClose} />
        ))}
      </div>

      {/* 총 잔량과 비율 */}
      <div className="border-t border-border px-3 py-3">
        <div className="flex justify-between text-xs tabular-nums">
          <span>
            <span className="text-muted-foreground">총 매도 </span>
            <span className="font-medium text-down">{formatNumber(book.totalAsk)}</span>
          </span>
          <span>
            <span className="text-muted-foreground">총 매수 </span>
            <span className="font-medium text-up">{formatNumber(book.totalBid)}</span>
          </span>
        </div>
        <div className="mt-2 flex h-1.5 gap-px overflow-hidden rounded-full bg-muted">
          {total > 0 && (
            <>
              <div className="bg-down" style={{ width: `${askShare}%` }} />
              <div className="bg-up" style={{ width: `${100 - askShare}%` }} />
            </>
          )}
        </div>
        <div className="mt-1 flex justify-between text-[11px] tabular-nums text-muted-foreground">
          <span>{total > 0 ? `${askShare.toFixed(1)}%` : '-'}</span>
          <span>{total > 0 ? `${(100 - askShare).toFixed(1)}%` : '-'}</span>
        </div>
      </div>
    </Card>
  );
}

/** 불러오는 중 자리(머리 + 10줄 + 합계) */
function OrderBookSkeleton() {
  return (
    <Card className="overflow-hidden" aria-hidden>
      <div className="h-8 border-b border-border bg-muted/50" />
      <div className="divide-y divide-border/70">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="px-2 py-1.5">
            <div className="h-5 animate-pulse rounded-md bg-muted/70" />
          </div>
        ))}
      </div>
      <div className="border-t border-border px-3 py-3">
        <div className="h-4 animate-pulse rounded-md bg-muted" />
        <div className="mt-2 h-1.5 animate-pulse rounded-full bg-muted" />
        <div className="mt-1 h-4 animate-pulse rounded-md bg-muted/70" />
      </div>
    </Card>
  );
}

export default function OrderBook({ code }: { code: string }) {
  const { data, isPending, isError } = useOrderBook(code);

  return (
    <section className="min-w-0">
      <SectionHeader title="호가">
        <span className="text-xs text-muted-foreground">{DELAY_NOTE}</span>
      </SectionHeader>
      {isPending ? (
        <OrderBookSkeleton />
      ) : isError || !data ? (
        <Card>
          <EmptyState>호가를 불러오지 못했습니다.</EmptyState>
        </Card>
      ) : data.asks.length === 0 && data.bids.length === 0 ? (
        <Card>
          <EmptyState>호가 정보가 없습니다.</EmptyState>
        </Card>
      ) : (
        <OrderBookBody book={data} />
      )}
    </section>
  );
}
