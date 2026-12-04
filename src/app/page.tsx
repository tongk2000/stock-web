/**
 * 홈페이지 — 시장 지수, 시장지표, 관심 종목, 오늘의 랭킹, 업종·테마, 주요 뉴스, 토론.
 *
 * - 시장 지수: 서버에서 한 번 읽어(`fetchMarketOverview`) `MarketBoard`에 넘기고, 이후는 클라이언트가 폴링
 * - 시장지표: 환율·금리·원자재 대표 값 타일 줄(`IndicatorStrip`)
 * - 관심 종목: 즐겨찾기 종목 주가 카드 그리드
 * - 오늘의 랭킹: 거래대금·인기 검색·상승·하락 상위(네이버 실시간 목록)와 업종·테마 상위
 * - 주요 뉴스, 토론(관심 종목 글. 없으면 전체 최근 글)
 *
 * 외부 API·DB를 읽는 구역은 각자 `Suspense`로 감싸 하나가 늦어도 나머지가 먼저 뜹니다.
 */

import { Suspense } from 'react';
import FavoriteStockPrices from '@/components/stock/FavoriteStockPrices';
import HomeDiscussion from '@/components/discussion/HomeDiscussion';
import MarketBoard, { MarketBoardSkeleton } from '@/components/market/MarketBoard';
import IndicatorStrip from '@/components/market/IndicatorStrip';
import RankingTabsCard, { type RankingTabList } from '@/components/market/RankingTabsCard';
import GroupTopCard from '@/components/market/GroupTopCard';
import MarketNewsList from '@/components/market/MarketNewsList';
import { PageShell } from '@/components/layout/PageShell';
import { Card, EmptyState, SectionHeader } from '@/components/ui/card';
import { fetchMarketOverview } from '@/lib/market-index';
import { fetchMarketIndicators } from '@/lib/market-indicators';
import { fetchLiveStocks, fetchMarketNews, fetchStockGroups, liveToRankingRows } from '@/lib/naver-stocks';
import { getMoversRanking, getVolumeRanking } from '@/lib/rankings';
import { RANKING } from '@/lib/constants';

/** 홈 랭킹 표에 보이는 행 수 */
const HOME_RANKING_ROWS = 10;
/** 홈 주요 뉴스 건수 */
const HOME_NEWS_COUNT = 6;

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
        <SectionHeader title="시장지표" href="/indicators" />
        <Suspense fallback={<div className="h-[82px] animate-pulse rounded-xl bg-muted/50" aria-hidden />}>
          <IndicatorSection />
        </Suspense>
      </section>

      <section>
        <SectionHeader title="관심 종목" />
        <FavoriteStockPrices />
      </section>

      <div className="@container">
        <div className="grid gap-x-4 gap-y-8 @3xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Suspense fallback={<BlockSkeleton height={560} />}>
            <RankingSection />
          </Suspense>
          <Suspense fallback={<BlockSkeleton height={560} />}>
            <GroupSection />
          </Suspense>
        </div>
      </div>

      <section>
        <SectionHeader title="주요 뉴스" href="/news" />
        <Suspense fallback={<BlockSkeleton height={360} bare />}>
          <NewsSection />
        </Suspense>
      </section>

      <HomeDiscussion />
    </PageShell>
  );
}

async function MarketSection() {
  const overview = await fetchMarketOverview();
  // 국내 지수를 하나도 못 받았으면 클라이언트가 다시 시도하게 둔다
  return <MarketBoard initial={overview.domestic.length > 0 ? overview : undefined} />;
}

async function IndicatorSection() {
  const indicators = await fetchMarketIndicators();
  return <IndicatorStrip initial={indicators.groups.length > 0 ? indicators : undefined} />;
}

async function RankingSection() {
  const [volume, popular, gainers, losers] = await Promise.all([
    getVolumeRanking('value', HOME_RANKING_ROWS),
    fetchLiveStocks('popular', HOME_RANKING_ROWS),
    getMoversRanking('gainers', HOME_RANKING_ROWS),
    getMoversRanking('losers', HOME_RANKING_ROWS),
  ]);

  const lists: RankingTabList[] = [
    { key: 'value', label: '거래대금', metricHeader: '거래대금', href: '/rankings/volume', rows: volume },
    // 인기 검색은 전체 페이지가 없고, 받지 못했으면 탭을 뺀다
    ...(popular
      ? [{ key: 'popular', label: '인기', metricHeader: '등락률', rows: liveToRankingRows(popular, 'changeRate') }]
      : []),
    { key: 'gainers', label: '상승', metricHeader: '등락률', href: '/rankings/movers', rows: gainers },
    { key: 'losers', label: '하락', metricHeader: '등락률', href: '/rankings/movers?tab=losers', rows: losers },
  ];

  return <RankingTabsCard title="오늘의 랭킹" lists={lists} />;
}

async function GroupSection() {
  const size = RANKING.HUB_PREVIEW_SIZE;
  const [industries, themes] = await Promise.all([fetchStockGroups('industry'), fetchStockGroups('theme')]);

  return (
    <div className="space-y-8">
      <section>
        <SectionHeader title="업종 상위" href="/rankings/industries" />
        <Card className="overflow-hidden">
          {industries && industries.length > 0 ? (
            <GroupTopCard
              title="업종"
              href="/rankings/industries"
              basePath="/rankings/industries"
              groups={industries.slice(0, size)}
            />
          ) : (
            <EmptyState>업종 정보를 불러오지 못했습니다.</EmptyState>
          )}
        </Card>
      </section>
      <section>
        <SectionHeader title="테마 상위" href="/rankings/themes" />
        <Card className="overflow-hidden">
          {themes && themes.length > 0 ? (
            <GroupTopCard
              title="테마"
              href="/rankings/themes"
              basePath="/rankings/themes"
              groups={themes.slice(0, size)}
            />
          ) : (
            <EmptyState>테마 정보를 불러오지 못했습니다.</EmptyState>
          )}
        </Card>
      </section>
    </div>
  );
}

async function NewsSection() {
  const news = await fetchMarketNews(HOME_NEWS_COUNT);
  return (
    <Card className="overflow-hidden">
      {news && news.length > 0 ? (
        <MarketNewsList items={news} />
      ) : (
        <EmptyState>뉴스를 불러오지 못했습니다.</EmptyState>
      )}
    </Card>
  );
}

/** 구역이 오기 전 자리. `bare`가 아니면 구역 제목 자리도 함께 둔다 */
function BlockSkeleton({ height, bare = false }: { height: number; bare?: boolean }) {
  return (
    <div aria-hidden>
      {!bare && <div className="mb-2.5 h-6 w-28 animate-pulse rounded bg-muted" />}
      <Card className="animate-pulse bg-muted/50" style={{ height }} />
    </div>
  );
}
