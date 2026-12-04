'use client';

/**
 * IndicatorStrip
 *
 * 시장지표 요약 타일 줄(달러/원, 엔/원, 달러인덱스, 한·미 국채 10년, WTI, 국제 금, VIX).
 * 홈에 놓는 `IndicatorStrip`(폴링 포함)과, 시장지표 페이지 위쪽에서도 같이 쓰는
 * 타일 `IndicatorTile`·`IndicatorTiles`(상태 없음)를 내보냅니다.
 * 좁은 칸에서는 가로로 밀어 보고, 넓은 칸(@3xl)에서는 4열 격자입니다. `@container` 안에서 렌더됩니다.
 */

import { useMarketIndicators } from '@/hooks/useMarketIndicators';
import { pickSummary, type IndicatorQuote, type MarketIndicators } from '@/lib/market-indicators';
import { formatNumber, formatPercent, formatSigned, toneClass } from '@/lib/format';
import { cardClass } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { quoteTilesRow } from './parts';

/** 지표 타일 한 칸. `QuoteTile`과 같은 모양이고 지표마다 소수 자릿수가 다르다 */
export function IndicatorTile({ quote }: { quote: IndicatorQuote }) {
  return (
    <div className={cn(cardClass, 'block min-w-36 shrink-0 px-3.5 py-3 @3xl:min-w-0')}>
      <p className="truncate text-xs font-medium text-muted-foreground">{quote.name}</p>
      <p className="mt-1 text-[15px] font-semibold tabular-nums text-foreground">
        {formatNumber(quote.value, quote.digits)}
        {quote.unit === '%' && <span className="ml-0.5 text-xs font-medium text-muted-foreground">%</span>}
      </p>
      <p className={cn('mt-0.5 text-xs font-medium tabular-nums', toneClass(quote.changeRate, 'text-muted-foreground'))}>
        {formatSigned(quote.change, quote.digits)} ({formatPercent(quote.changeRate)})
      </p>
    </div>
  );
}

/** 타일 줄. 바깥에 `@container`가 있어야 한다(`IndicatorStrip`·`IndicatorBoard`가 둔다) */
export function IndicatorTiles({ quotes }: { quotes: IndicatorQuote[] }) {
  if (quotes.length === 0) return null;
  return (
    <div className={cn(quoteTilesRow, '@3xl:grid-cols-4')}>
      {quotes.map((q) => (
        <IndicatorTile key={q.code} quote={q} />
      ))}
    </div>
  );
}

/** 홈용 요약 줄. 전체 표는 `/indicators`. 값이 없으면 아무것도 그리지 않는다 */
export default function IndicatorStrip({ initial }: { initial?: MarketIndicators }) {
  const { data } = useMarketIndicators(initial);
  const quotes = pickSummary(data);
  if (quotes.length === 0) return null;
  return (
    <div className="@container">
      <IndicatorTiles quotes={quotes} />
    </div>
  );
}
