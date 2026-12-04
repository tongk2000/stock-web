/**
 * QuoteSection
 *
 * 종목 상세의 "시세" 탭 본문입니다. 호가 카드(`OrderBook`)와 일별 시세 표를 놓습니다.
 * 칸이 넓으면(@4xl) 왼쪽에 좁은 호가, 오른쪽에 일별 시세, 좁으면 호가가 위·일별 시세가 아래.
 *
 * 일별 시세는 `/api/stocks/[code]/quote`의 최근 20영업일(종가/전일비/등락률/시가/고가/저가/거래량)을
 * 카드 한 장 안의 표로 보여줍니다. 좁은 칸에서는 표가 카드 안에서 가로로 스크롤됩니다.
 */

'use client';

import { cn } from '@/lib/utils';
import { useStockTabData } from '@/hooks/useStockTabData';
import TabStatus, { signed, toneClass } from '@/components/stock/TabStatus';
import { Card, SectionHeader } from '@/components/ui/card';
import OrderBook from '@/components/stock/OrderBook';

// 표 칸 공통 모양. 숫자 칸은 오른쪽 정렬(첫 칸만 왼쪽), 양 끝 칸은 카드 안쪽 여백에 맞춘다
const TH = 'px-3 py-2 text-right font-medium whitespace-nowrap first:pl-4 last:pr-4';
const TD = 'px-3 py-2.5 text-right whitespace-nowrap first:pl-4 last:pr-4';

interface QuoteRow {
  date: string;
  close: number;
  change: number;
  changeRate: number;
  open: number;
  high: number;
  low: number;
  volume: number;
}

export default function QuoteSection({ stockCode }: { stockCode: string }) {
  return (
    <div className="@container">
      <div className="grid gap-6 @4xl:grid-cols-[20rem_minmax(0,1fr)] @4xl:items-start">
        <OrderBook code={stockCode} />
        <section className="min-w-0">
          <SectionHeader title="일별 시세">
            <span className="text-xs text-muted-foreground">최근 20영업일</span>
          </SectionHeader>
          <DailyQuotes stockCode={stockCode} />
        </section>
      </div>
    </div>
  );
}

/** 일별 시세 표(최근 20영업일) */
function DailyQuotes({ stockCode }: { stockCode: string }) {
  const { data, loading, error } = useStockTabData<QuoteRow>(`/api/stocks/${stockCode}/quote`);

  if (loading) return <TabStatus text="불러오는 중..." />;
  if (error || !data) return <TabStatus text="시세를 불러오지 못했습니다." />;
  if (data.length === 0) return <TabStatus text="시세 데이터가 없습니다." />;

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm tabular-nums">
          <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className={cn(TH, 'text-left')}>일자</th>
              <th className={TH}>종가</th>
              <th className={TH}>전일비</th>
              <th className={TH}>등락률</th>
              <th className={TH}>시가</th>
              <th className={TH}>고가</th>
              <th className={TH}>저가</th>
              <th className={TH}>거래량</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {data.map((row) => (
              <tr key={row.date} className="transition-colors hover:bg-accent/60">
                <td className={cn(TD, 'text-left text-muted-foreground')}>{row.date.replace(/-/g, '.')}</td>
                <td className={cn(TD, 'font-semibold', toneClass(row.change))}>
                  {row.close.toLocaleString('ko-KR')}
                </td>
                <td className={cn(TD, toneClass(row.change))}>{signed(row.change)}</td>
                <td className={cn(TD, toneClass(row.changeRate))}>
                  {row.changeRate > 0 ? '+' : ''}
                  {row.changeRate.toFixed(2)}%
                </td>
                <td className={TD}>{row.open.toLocaleString('ko-KR')}</td>
                <td className={TD}>{row.high.toLocaleString('ko-KR')}</td>
                <td className={TD}>{row.low.toLocaleString('ko-KR')}</td>
                <td className={cn(TD, 'text-muted-foreground')}>{row.volume.toLocaleString('ko-KR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
