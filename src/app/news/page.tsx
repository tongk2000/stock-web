/**
 * 뉴스 페이지 (서버 컴포넌트)
 *
 * URL: /news
 *
 * 네이버 증권의 주요 뉴스 최신 30건을 보입니다(제목·요약·언론사·시각, 원문은 새 창).
 */

import MarketNewsList from '@/components/market/MarketNewsList';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { Card, EmptyState } from '@/components/ui/card';
import { fetchMarketNews } from '@/lib/naver-stocks';

export const metadata = { title: '증권 뉴스' };

/** 한 번에 보이는 기사 수 */
const NEWS_COUNT = 30;

export default async function NewsPage() {
  const news = await fetchMarketNews(NEWS_COUNT);

  return (
    <PageShell>
      <PageHeader title="뉴스" description="증권 주요 뉴스. 기사를 누르면 원문이 새 창으로 열립니다." />
      <Card className="overflow-hidden">
        {news && news.length > 0 ? (
          <MarketNewsList items={news} showSummary />
        ) : (
          <EmptyState>뉴스를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.</EmptyState>
        )}
      </Card>
    </PageShell>
  );
}
