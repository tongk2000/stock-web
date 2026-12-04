/**
 * PostStockContext
 *
 * 글 상세(/discussions/[id]) 맨 위의 종목 맥락 카드. 어느 종목 이야기인지 한눈에 보이게
 * 종목명·코드·시장, 현재가와 등락(`useStockSummary`), '종목 토론방' 버튼을 한 줄에 놓는다.
 *
 * - 카드 전체가 종목 상세(`/stocks/{code}`, 기본 탭이 토론방)로 가는 링크다. 버튼 모양은
 *   링크 안의 표시일 뿐이라 링크를 겹치지 않는다.
 * - 시세는 받기 전에는 자리만 잡고, 받지 못하면(오류·현재가 없음) 숨긴다.
 * - 모바일에서는 이름 줄 아래에 시세가 내려가 두 줄, `sm` 이상은 한 줄.
 */

'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cardClass } from '@/components/ui/card';
import { useStockSummary } from '@/hooks/useStockSummary';
import { formatNumber, formatPercent, formatSigned, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';

const MARKET_LABEL: Record<string, string> = { KOSPI: '코스피', KOSDAQ: '코스닥' };

interface Props {
  code: string;
  /** 종목명(없으면 코드를 그대로 보인다) */
  name?: string | null;
  /** stocks.market(KOSPI·KOSDAQ 등) */
  market?: string | null;
  className?: string;
}

export default function PostStockContext({ code, name, market, className }: Props) {
  return (
    <Link
      href={`/stocks/${code}`}
      className={cn(
        cardClass,
        'flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/40',
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="truncate text-[15px] font-semibold text-foreground">{name ?? code}</span>
          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
            {code}
            {market && (
              <>
                <span className="mx-1 text-muted-foreground/50" aria-hidden>
                  ·
                </span>
                {MARKET_LABEL[market] ?? market}
              </>
            )}
          </span>
        </div>
        <StockQuote code={code} />
      </div>

      <span className="flex h-8 shrink-0 items-center gap-0.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground sm:h-9 sm:px-3 sm:text-sm">
        종목 토론방
        <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
      </span>
    </Link>
  );
}

/** 현재가와 전일 대비(폭·률). 받기 전에는 자리표시자, 못 받으면 아무것도 그리지 않는다 */
function StockQuote({ code }: { code: string }) {
  const { data, isPending } = useStockSummary(code);

  if (isPending) {
    return <span className="h-5 w-32 animate-pulse rounded bg-muted" aria-hidden />;
  }
  if (!data || data.price == null) return null;

  const tone = toneClass(data.changeRate ?? data.change, 'text-muted-foreground');
  return (
    <span className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
      <span className="text-sm font-semibold text-foreground">{formatNumber(data.price)}원</span>
      <span className={cn('text-xs font-medium', tone)}>
        {formatSigned(data.change)} ({formatPercent(data.changeRate)})
      </span>
    </span>
  );
}
