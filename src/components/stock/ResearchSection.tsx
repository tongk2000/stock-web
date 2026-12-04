/**
 * ResearchSection
 *
 * 종목 상세의 "리서치" 탭 본문입니다. `/api/stocks/[code]/research`의 증권사 종목 리포트를
 * 카드 한 장 안의 행 목록으로 보여주고(행 전체가 링크), 누르면 네이버 증권의 리포트 원문을 새 탭으로 엽니다.
 */

'use client';

import { useStockTabData } from '@/hooks/useStockTabData';
import { researchUrl, type ResearchItem } from '@/lib/stock-finance';
import TabStatus from '@/components/stock/TabStatus';
import { Card } from '@/components/ui/card';

const DOT = (
  <span className="mx-1 text-muted-foreground/50" aria-hidden>
    ·
  </span>
);

export default function ResearchSection({ stockCode }: { stockCode: string }) {
  const { data, loading, error } = useStockTabData<ResearchItem>(`/api/stocks/${stockCode}/research`);

  if (loading) return <TabStatus text="불러오는 중..." />;
  if (error || !data) return <TabStatus text="리서치를 불러오지 못했습니다." />;
  if (data.length === 0) return <TabStatus text="증권사 리포트가 없습니다." />;

  return (
    <Card className="overflow-hidden">
      <ul className="divide-y divide-border/70">
        {data.map((item) => (
          <li key={item.id}>
            <a
              href={researchUrl(item.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="block px-4 py-3.5 transition-colors hover:bg-accent/60"
            >
              <p className="text-sm font-medium text-foreground">{item.title}</p>
              {item.preview && (
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.preview}</p>
              )}
              <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">
                {item.broker}
                {DOT}
                {item.date.replace(/-/g, '.')}
                {DOT}
                조회 {item.readCount.toLocaleString('ko-KR')}
              </p>
            </a>
          </li>
        ))}
      </ul>
    </Card>
  );
}
