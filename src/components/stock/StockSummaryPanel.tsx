/**
 * StockSummaryPanel
 *
 * 종목 상세 차트 아래의 "투자 정보" 카드 한 장: 오늘·52주 범위 막대(현재가 위치),
 * 증권사 컨센서스(목표주가와 괴리율, 투자의견 다섯 칸 게이지), 핵심 지표 격자
 * (전일·시고저, 거래량·대금, 시가총액, 외인소진율, PER·EPS·PBR·BPS·배당).
 *
 * 데이터는 `useStockSummary`(`/api/stocks/[code]/summary`, 장중 30초 폴링). 칸 폭에 따라
 * 격자 열 수가 바뀐다(`@container`). 불러오는 중에는 같은 높이의 스켈레톤, 실패하면 숨긴다.
 * `StockSummarySkeleton`은 `app/stocks/[code]/loading.tsx`도 쓴다.
 */

'use client';

import { cn } from '@/lib/utils';
import { formatNumber, formatPercent, toneClass } from '@/lib/format';
import {
  formatKrwUnits,
  RECOMM_LABELS,
  rangePosition,
  recommLabel,
  upsidePercent,
  type StockSummary,
} from '@/lib/stock-summary';
import { useStockSummary } from '@/hooks/useStockSummary';
import { Card, SectionHeader } from '@/components/ui/card';
import { MarketStatus } from '@/components/market/parts';

/** 지표 격자 한 칸 */
interface Metric {
  label: string;
  value: string;
  /** 값 색 클래스(등락) */
  tone?: string;
}

const won = (v: number | null) => (v == null ? '-' : `${formatNumber(v)}원`);
const times = (v: number | null) => (v == null ? '-' : `${formatNumber(v, 2)}배`);
const pct = (v: number | null) => (v == null ? '-' : `${formatNumber(v, 2)}%`);

/** 지표 격자의 칸들. ETF처럼 가치 지표가 모두 없으면 그 칸들을 뺀다 */
function buildMetrics(s: StockSummary): Metric[] {
  const vsPrev = (v: number | null) =>
    v != null && s.prevClose != null ? toneClass(v - s.prevClose) : undefined;

  const price: Metric[] = [
    { label: '전일', value: formatNumber(s.prevClose) },
    { label: '시가', value: formatNumber(s.open), tone: vsPrev(s.open) },
    { label: '고가', value: formatNumber(s.high), tone: vsPrev(s.high) },
    { label: '저가', value: formatNumber(s.low), tone: vsPrev(s.low) },
    { label: '거래량', value: formatNumber(s.volume) },
    { label: '거래대금', value: formatKrwUnits(s.tradingValue) },
    { label: '시가총액', value: formatKrwUnits(s.marketCap) },
    { label: '외인소진율', value: pct(s.foreignRate) },
  ];

  const valuation: Metric[] = [
    { label: 'PER', value: times(s.per) },
    { label: '추정PER', value: times(s.cnsPer) },
    { label: 'PBR', value: times(s.pbr) },
    { label: '배당수익률', value: pct(s.dividendYield) },
    { label: 'EPS', value: won(s.eps) },
    { label: '추정EPS', value: won(s.cnsEps) },
    { label: 'BPS', value: won(s.bps) },
    { label: '주당배당금', value: won(s.dividend) },
  ];
  const hasValuation = [s.per, s.cnsPer, s.pbr, s.dividendYield, s.eps, s.cnsEps, s.bps, s.dividend].some(
    (v) => v != null,
  );

  return hasValuation ? [...price, ...valuation] : price;
}

/** 최저~최고 막대 위에 현재가 위치 점 */
function RangeBar({
  label,
  low,
  high,
  value,
}: {
  label: string;
  low: number | null;
  high: number | null;
  value: number | null;
}) {
  const pos = rangePosition(value, low, high);
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="relative mt-2.5 h-1.5 rounded-full bg-muted">
        {pos != null && (
          <>
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-primary/25"
              style={{ width: `${pos * 100}%` }}
            />
            <div
              aria-hidden
              className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-primary"
              style={{ left: `${pos * 100}%` }}
            />
          </>
        )}
      </div>
      <div className="mt-1.5 flex justify-between text-xs tabular-nums">
        <span className="text-down">{formatNumber(low)}</span>
        <span className="text-up">{formatNumber(high)}</span>
      </div>
    </div>
  );
}

/** 목표주가·괴리율과 투자의견 다섯 칸 게이지 */
function ConsensusBlock({ s }: { s: StockSummary }) {
  const c = s.consensus!;
  const upside = upsidePercent(c.targetPrice, s.price);
  const label = recommLabel(c.recommMean);
  // 칸 i(0~4)의 가운데가 의견 i+1. 평균 m의 점은 ((m - 1) + 0.5) / 5 지점
  const markerPos =
    c.recommMean != null ? ((Math.min(5, Math.max(1, c.recommMean)) - 0.5) / 5) * 100 : null;
  const activeIdx = label ? RECOMM_LABELS.indexOf(label as (typeof RECOMM_LABELS)[number]) : -1;

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div className="flex items-baseline gap-2">
          <span className="text-xs text-muted-foreground">목표주가</span>
          <span className="text-base font-semibold tabular-nums text-foreground">{won(c.targetPrice)}</span>
          {upside != null && (
            <span className={cn('text-sm font-medium tabular-nums', toneClass(upside))}>
              {formatPercent(upside, 1)}
            </span>
          )}
        </div>
        {c.recommMean != null && (
          <span className="text-xs text-muted-foreground">
            투자의견 <span className="font-semibold tabular-nums text-foreground">{c.recommMean.toFixed(2)}</span>
            {label && <span className="ml-1 font-medium text-primary">{label}</span>}
          </span>
        )}
      </div>

      {markerPos != null && (
        <div className="mt-3">
          <div className="relative">
            <div className="flex gap-0.5">
              {RECOMM_LABELS.map((l, i) => (
                <div
                  key={l}
                  className={cn(
                    'h-1.5 flex-1 first:rounded-l-full last:rounded-r-full',
                    i === activeIdx ? 'bg-primary' : 'bg-muted',
                  )}
                />
              ))}
            </div>
            <div
              aria-hidden
              className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-foreground"
              style={{ left: `${markerPos}%` }}
            />
          </div>
          <div className="mt-1.5 flex">
            {RECOMM_LABELS.map((l, i) => (
              <span
                key={l}
                className={cn(
                  'flex-1 text-center text-[11px]',
                  i === activeIdx ? 'font-semibold text-foreground' : 'text-muted-foreground',
                )}
              >
                {l}
              </span>
            ))}
          </div>
        </div>
      )}

      <p className="mt-2 text-[11px] text-muted-foreground">
        최근 3개월 증권사 전망 평균
        {c.date && <span className="tabular-nums"> · {c.date.replace(/-/g, '.')} 기준</span>}
      </p>
    </div>
  );
}

/** 지표 격자. 좁은 칸 2열, 넓은 칸(@xl) 4열 */
const METRIC_GRID = 'grid grid-cols-2 gap-x-4 gap-y-3 @xl:grid-cols-4';

function MetricGrid({ metrics }: { metrics: Metric[] }) {
  return (
    <dl className={METRIC_GRID}>
      {metrics.map((m) => (
        <div key={m.label} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{m.label}</dt>
          <dd className={cn('mt-0.5 truncate text-sm font-medium tabular-nums', m.tone ?? 'text-foreground')}>
            {m.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** 패널 틀(구역 제목 + 카드). 본문과 스켈레톤이 같이 쓴다 */
function PanelFrame({ right, children }: { right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <SectionHeader title="투자 정보">{right}</SectionHeader>
      <Card className="@container p-4">{children}</Card>
    </section>
  );
}

/** 불러오는 중 자리(본문과 높이를 맞춘다). 서버의 `loading.tsx`도 쓴다 */
export function StockSummarySkeleton() {
  const bar = (
    <div>
      <div className="h-4 w-20 animate-pulse rounded-md bg-muted" />
      <div className="mt-2.5 h-1.5 animate-pulse rounded-full bg-muted" />
      <div className="mt-1.5 h-4 animate-pulse rounded-md bg-muted/70" />
    </div>
  );
  return (
    <PanelFrame>
      <div aria-hidden>
        <div className="grid gap-5 @2xl:grid-cols-2">
          <div className="space-y-4">
            {bar}
            {bar}
          </div>
          <div className="space-y-3">
            <div className="h-6 w-48 animate-pulse rounded-md bg-muted" />
            <div className="h-1.5 animate-pulse rounded-full bg-muted" />
            <div className="h-4 animate-pulse rounded-md bg-muted/70" />
            <div className="h-4 w-40 animate-pulse rounded-md bg-muted/70" />
          </div>
        </div>
        <div className="mt-5 border-t border-border/70 pt-4">
          <div className={METRIC_GRID}>
            {Array.from({ length: 16 }, (_, i) => (
              <div key={i}>
                <div className="h-4 w-14 animate-pulse rounded-md bg-muted/70" />
                <div className="mt-0.5 h-5 w-20 animate-pulse rounded-md bg-muted" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </PanelFrame>
  );
}

export default function StockSummaryPanel({ code }: { code: string }) {
  const { data: s, isPending, isError } = useStockSummary(code);

  if (isPending) return <StockSummarySkeleton />;
  // 실패하면 조용히 숨긴다(차트와 탭은 그대로 쓸 수 있다)
  if (isError || !s) return null;

  const hasConsensus = s.consensus != null;
  const today = <RangeBar label="오늘 범위" low={s.low} high={s.high} value={s.price} />;
  const year = <RangeBar label="52주 범위" low={s.low52w} high={s.high52w} value={s.price} />;

  return (
    <PanelFrame right={s.tradedAt ? <MarketStatus status={s.marketStatus} tradedAt={s.tradedAt} /> : undefined}>
      {/* 위: 범위 막대와 컨센서스. 컨센서스가 없으면 두 막대를 나란히 */}
      <div className="grid gap-5 @2xl:grid-cols-2 @2xl:gap-8">
        {hasConsensus ? (
          <>
            <div className="space-y-4">
              {today}
              {year}
            </div>
            <ConsensusBlock s={s} />
          </>
        ) : (
          <>
            {today}
            {year}
          </>
        )}
      </div>

      <div className="mt-5 border-t border-border/70 pt-4">
        <MetricGrid metrics={buildMetrics(s)} />
      </div>
    </PanelFrame>
  );
}
