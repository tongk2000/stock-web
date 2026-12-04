/**
 * 홈페이지 — 시장 지수, 관심 종목 시세, 오늘의 랭킹 미리보기, 토론.
 *
 * - 시장 지수: 서버에서 한 번 읽어(`fetchMarketOverview`) `MarketBoard`에 넘기고, 이후는 클라이언트가 폴링
 * - 관심 종목: 즐겨찾기 종목 주가 카드 그리드
 * - 오늘의 랭킹: 거래대금·상승률 상위 미리보기
 * - 토론: 관심 종목 글(없으면 전체 최근 글)
 *
 * 지수와 랭킹은 각자 `Suspense`로 감싸 외부 API·DB가 늦어도 나머지가 먼저 뜹니다.
 */

import { Suspense } from 'react';
import FavoriteStockPrices from '@/components/stock/FavoriteStockPrices';
import RankingTable from '@/components/stock/RankingTable';
import HomeDiscussion from '@/components/discussion/HomeDiscussion';
import MarketBoard, { MarketBoardSkeleton } from '@/components/market/MarketBoard';
import { PageShell } from '@/components/layout/PageShell';
import { Card, SectionHeader } from '@/components/ui/card';
import { fetchMarketOverview } from '@/lib/market-index';
import { getMoversRanking, getVolumeRanking } from '@/lib/rankings';
import { RANKING } from '@/lib/constants';

export default function Home() {
  return (
    <PageShell className="space-y-8">
      <h1 className="sr-only">주식 앱 홈</h1>

      <section>
        <SectionHeader title="시장 지수" href="/indices" linkLabel="지수 상세" />
        <Suspense fallback={<MarketBoardSkeleton />}>
          <MarketSection />
        </Suspense>
      </section>

      <section>
        <SectionHeader title="관심 종목" />
        <FavoriteStockPrices />
      </section>

      <Suspense fallback={<RankingPreviewSkeleton />}>
        <RankingPreview />
      </Suspense>

      <HomeDiscussion />
    </PageShell>
  );
}

async function MarketSection() {
  const overview = await fetchMarketOverview();
  // 국내 지수를 하나도 못 받았으면 클라이언트가 다시 시도하게 둔다
  return <MarketBoard initial={overview.domestic.length > 0 ? overview : undefined} />;
}

async function RankingPreview() {
  const size = RANKING.HUB_PREVIEW_SIZE;
  const [volume, gainers] = await Promise.all([
    getVolumeRanking('value', size),
    getMoversRanking('gainers', size),
  ]);

  return (
    <div className="grid gap-x-4 gap-y-8 lg:grid-cols-2">
      <section>
        <SectionHeader title="거래대금 상위" href="/rankings/volume" />
        <RankingTable rows={volume} metricHeader="거래대금" />
      </section>
      <section>
        <SectionHeader title="상승률 상위" href="/rankings/movers" />
        <RankingTable rows={gainers} metricHeader="등락률" />
      </section>
    </div>
  );
}

function RankingPreviewSkeleton() {
  return (
    <div className="grid gap-x-4 gap-y-8 lg:grid-cols-2" aria-hidden>
      {[0, 1].map((i) => (
        <div key={i}>
          <div className="mb-2.5 h-6 w-28 animate-pulse rounded bg-muted" />
          <Card className="h-[304px] animate-pulse bg-muted/50" />
        </div>
      ))}
    </div>
  );
}
