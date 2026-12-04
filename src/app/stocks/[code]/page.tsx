/**
 * 종목 상세 페이지 (서버 컴포넌트)
 *
 * URL: /stocks/[code]  (e.g. /stocks/005930)
 *
 * 서버에서 종목 정보와 공식 토론방 ID를 조회한 뒤,
 * 클라이언트 컴포넌트(StockChartSection, StockDetailTabs)에 전달합니다.
 *
 * 구성:
 * 틀은 PageShell. 종목을 못 찾으면 Card + EmptyState 안내만 보인다.
 *
 *   1. 종목 머리 (이름, 코드·시장은 보조 글자, 오른쪽 끝에 즐겨찾기 버튼)
 *   2. StockChartSection (차트 + 보조지표 + 메모)
 *   3. StockSummaryPanel (투자 정보: 범위 막대, 컨센서스, 핵심 지표. 클라이언트에서 네이버 요약을 폴링)
 *   4. StockDetailTabs (기업정보 · 재무 · 시세 · 토론방 · 뉴스 · 공시 · 리서치 · 수급현황)
 *
 * RecentStockTracker가 이 종목을 '최근 본 종목'에 기록한다(화면에는 없다).
 */

import { createClient } from '@/lib/supabase/server';
import StockChartSection from '@/components/stock/StockChartSection';
import { FavoriteButton } from '@/components/stock/FavoriteButton';
import StockDetailTabs from '@/components/stock/StockDetailTabs';
import StockSummaryPanel from '@/components/stock/StockSummaryPanel';
import RecentStockTracker from '@/components/stock/RecentStockTracker';
import { PageShell } from '@/components/layout/PageShell';
import { Card, EmptyState } from '@/components/ui/card';

const MARKET_LABEL: Record<string, string> = {
  KOSPI: '코스피',
  KOSDAQ: '코스닥',
};

interface Props {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { code } = await params;
  const supabase = await createClient();
  const { data: stock } = await supabase
    .from('stocks')
    .select('name')
    .eq('code', code)
    .single();

  return {
    title: stock ? `${stock.name} (${code})` : code,
  };
}

export default async function StockPage({ params }: Props) {
  const { code } = await params;
  const supabase = await createClient();

  const [{ data: stock }, { data: room }] = await Promise.all([
    supabase.from('stocks').select('code, name, market').eq('code', code).single(),
    supabase
      .from('discussion_rooms')
      .select('id')
      .eq('stock_code', code)
      .eq('is_official', true)
      .single(),
  ]);

  if (!stock) {
    return (
      <PageShell>
        <Card>
          <EmptyState className="min-h-48">종목을 찾을 수 없습니다: {code}</EmptyState>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell>
      {/* 종목 머리: 이름·코드·시장, 오른쪽 끝에 즐겨찾기 */}
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {stock.name}
          </h1>
          <p className="text-sm tabular-nums text-muted-foreground">
            {stock.code}
            <span className="mx-1.5 text-muted-foreground/50" aria-hidden>
              ·
            </span>
            {MARKET_LABEL[stock.market] ?? stock.market}
          </p>
        </div>
        <FavoriteButton code={stock.code} name={stock.name} />
      </header>

      <StockChartSection code={code} />

      <StockSummaryPanel code={code} />

      {/* 화면에는 없다. 이 종목을 '최근 본 종목'에 기록한다 */}
      <RecentStockTracker code={stock.code} name={stock.name} />

      <StockDetailTabs stockCode={code} roomId={room?.id ?? null} />
    </PageShell>
  );
}
