/**
 * 시장 지수 화면의 작은 표시 부품: 장 상태, 등락 종목 막대, 투자자별 순매수, 보조 지수 타일.
 * 상태가 없어 서버·클라이언트 어디서나 쓸 수 있습니다.
 */

import Link from 'next/link';
import type { Breadth, IndexQuote, InvestorFlow } from '@/lib/market-index';
import { formatNumber, formatPercent, formatSigned, toneClass } from '@/lib/format';
import { cardClass } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/** "장중 · 13:19" / "장마감 · 12.04". `tradedAt`은 현지 시각 ISO 문자열 */
export function MarketStatus({
  status,
  tradedAt,
  className,
}: {
  status: string;
  tradedAt: string;
  className?: string;
}) {
  const open = status === 'OPEN';
  // ISO 문자열의 현지 날짜·시각 부분을 그대로 쓴다(브라우저 시간대와 무관)
  const when = open ? tradedAt.slice(11, 16) : tradedAt.slice(5, 10).replace('-', '.');
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs text-muted-foreground', className)}>
      <span
        className={cn(
          'size-1.5 rounded-full',
          open ? 'bg-emerald-500' : 'bg-muted-foreground/40',
        )}
        aria-hidden
      />
      {open ? '장중' : '장마감'}
      {when && <span className="tabular-nums">· {when}</span>}
    </span>
  );
}

/** 상승·보합·하락 종목 수를 한 줄 막대와 숫자로 */
export function BreadthBar({ breadth, className }: { breadth: Breadth; className?: string }) {
  const total = breadth.up + breadth.flat + breadth.down || 1;
  const pct = (n: number) => `${(n / total) * 100}%`;
  return (
    <div className={className}>
      <div className="flex h-1.5 gap-px overflow-hidden rounded-full bg-muted">
        <div className="bg-up" style={{ width: pct(breadth.up) }} />
        <div className="bg-muted-foreground/30" style={{ width: pct(breadth.flat) }} />
        <div className="bg-down" style={{ width: pct(breadth.down) }} />
      </div>
      <div className="mt-1.5 flex justify-between text-xs tabular-nums">
        <span className="text-up">상승 {formatNumber(breadth.up)}</span>
        <span className="text-muted-foreground">보합 {formatNumber(breadth.flat)}</span>
        <span className="text-down">하락 {formatNumber(breadth.down)}</span>
      </div>
    </div>
  );
}

const INVESTORS: { key: keyof InvestorFlow; label: string }[] = [
  { key: 'individual', label: '개인' },
  { key: 'foreign', label: '외국인' },
  { key: 'institution', label: '기관' },
];

/** 투자자별 순매수(억원) 세 칸 */
export function InvestorFlows({ flow, className }: { flow: InvestorFlow; className?: string }) {
  return (
    <dl className={cn('flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs', className)}>
      {INVESTORS.map(({ key, label }) => (
        <div key={key} className="flex items-baseline gap-1.5 whitespace-nowrap">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className={cn('font-medium tabular-nums', toneClass(flow[key]))}>
            {formatSigned(flow[key])}억
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** 보조 지수·환율 타일 한 칸. `href`가 있으면 링크 */
export function QuoteTile({ quote, href }: { quote: IndexQuote; href?: string }) {
  const body = (
    <>
      <p className="truncate text-xs font-medium text-muted-foreground">{quote.name}</p>
      <p className="mt-1 text-[15px] font-semibold tabular-nums text-foreground">
        {formatNumber(quote.value, 2)}
      </p>
      <p className={cn('mt-0.5 text-xs font-medium tabular-nums', toneClass(quote.changeRate, 'text-muted-foreground'))}>
        {formatSigned(quote.change, 2)} ({formatPercent(quote.changeRate)})
      </p>
    </>
  );
  const className = cn(cardClass, 'block min-w-36 shrink-0 px-3.5 py-3 @3xl:min-w-0');
  return href ? (
    <Link href={href} className={cn(className, 'transition-colors hover:border-foreground/20')}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** 타일 줄의 배치. 칸이 넓으면(@3xl) 고른 격자, 좁으면 가로로 미는 줄. `@container` 안에서 쓴다 */
export const quoteTilesRow =
  '-mx-3 flex gap-2 overflow-x-auto px-3 scrollbar-none sm:mx-0 sm:px-0 @3xl:grid @3xl:overflow-visible';

/**
 * 코스피200·해외 지수·환율을 한 줄로. 좁은 칸은 가로로 밀어 본다.
 * `columns`는 넓은 칸에서의 열 수(타일 수와 맞춘다).
 */
export function QuoteTiles({ quotes, columns = 5 }: { quotes: IndexQuote[]; columns?: 4 | 5 }) {
  if (quotes.length === 0) return null;
  return (
    <div className="@container">
      <div className={cn(quoteTilesRow, columns === 4 ? '@3xl:grid-cols-4' : '@3xl:grid-cols-5')}>
        {quotes.map((q) => (
          <QuoteTile
            key={q.code}
            quote={q}
            href={q.code === 'KPI200' ? '/indices?code=KPI200' : undefined}
          />
        ))}
      </div>
    </div>
  );
}
