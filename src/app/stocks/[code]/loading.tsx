/**
 * 종목 상세 페이지 로딩 스켈레톤 (Next.js Suspense 자동 연동)
 *
 * 실제 화면과 같은 틀: 종목 머리 → 현재가 줄 → 차트 카드(도구 줄 + 차트 자리) → 투자 정보 카드 → 탭 줄.
 * 차트 자리 높이는 `CandleChart` 래퍼(`h-[450px] md:h-[590px]`)와 맞춘다.
 */

import { PageShell } from '@/components/layout/PageShell';
import { Card } from '@/components/ui/card';
import { StockSummarySkeleton } from '@/components/stock/StockSummaryPanel';

export default function StockLoading() {
  return (
    <PageShell>
      <div aria-hidden>
        {/* 종목 머리 */}
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <div className="h-7 w-36 animate-pulse rounded-md bg-muted sm:h-8" />
            <div className="h-4 w-24 animate-pulse rounded-md bg-muted" />
          </div>
          <div className="h-9 w-24 animate-pulse rounded-lg bg-muted" />
        </div>

        {/* 현재가 줄 */}
        <div className="mb-4 space-y-2">
          <div className="h-9 w-56 animate-pulse rounded-md bg-muted" />
          <div className="h-3.5 w-32 animate-pulse rounded-md bg-muted" />
        </div>

        {/* 차트 카드 */}
        <Card className="p-2 sm:p-4">
          <div className="mb-3 flex items-center gap-2 px-1 sm:px-0">
            <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
            <div className="h-8 w-32 animate-pulse rounded-lg bg-muted" />
            <div className="ml-auto h-8 w-20 animate-pulse rounded-lg bg-muted" />
          </div>
          <div className="h-[450px] w-full animate-pulse rounded-lg bg-muted md:h-[590px]" />
        </Card>

        {/* 투자 정보 카드 */}
        <StockSummarySkeleton />

        {/* 탭 줄 */}
        <div className="mt-8 flex gap-4 border-b border-border pb-2.5">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="h-4 w-12 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      </div>
    </PageShell>
  );
}
