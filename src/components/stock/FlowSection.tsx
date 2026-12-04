/**
 * FlowSection
 *
 * 종목 상세의 "수급현황" 탭 본문입니다. `/api/stocks/[code]/flow`의 최근 20영업일
 * 투자자별 순매수량(개인/외국인/기관)과 외국인 보유율을 카드 한 장 안의 표로 보여주고,
 * 그 아래 '공매도' 구역에 KRX 공식 위젯을 카드로 붙입니다.
 */

"use client";

import { cn } from "@/lib/utils";
import { useStockTabData } from "@/hooks/useStockTabData";
import TabStatus, { signed, toneClass } from "@/components/stock/TabStatus";
import { Card, SectionHeader } from "@/components/ui/card";

// 표 칸 공통 모양. 숫자 칸은 오른쪽 정렬(첫 칸만 왼쪽), 양 끝 칸은 카드 안쪽 여백에 맞춘다
const TH = "px-3 py-2 text-right font-medium whitespace-nowrap first:pl-4 last:pr-4";
const TD = "px-3 py-2.5 text-right whitespace-nowrap first:pl-4 last:pr-4";

interface FlowRow {
  date: string;
  close: number;
  change: number;
  volume: number;
  individual: number;
  foreign: number;
  institution: number;
  foreignHoldRatio: number;
}

export default function FlowSection({ stockCode }: { stockCode: string }) {
  const { data, loading, error } = useStockTabData<FlowRow>(
    `/api/stocks/${stockCode}/flow`,
  );

  if (loading) return <TabStatus text="불러오는 중..." />;
  if (error || !data)
    return <TabStatus text="수급 정보를 불러오지 못했습니다." />;
  if (data.length === 0) return <TabStatus text="수급 데이터가 없습니다." />;

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm tabular-nums">
            <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className={cn(TH, "text-left")}>일자</th>
                <th className={TH}>종가</th>
                <th className={TH}>전일비</th>
                <th className={TH}>개인</th>
                <th className={TH}>외국인</th>
                <th className={TH}>기관</th>
                <th className={TH}>외국인 보유율</th>
                <th className={TH}>거래량</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {data.map((row) => (
                <tr key={row.date} className="transition-colors hover:bg-accent/60">
                  <td className={cn(TD, "text-left text-muted-foreground")}>
                    {row.date.replace(/-/g, ".")}
                  </td>
                  <td className={cn(TD, "font-semibold", toneClass(row.change))}>
                    {row.close.toLocaleString("ko-KR")}
                  </td>
                  <td className={cn(TD, toneClass(row.change))}>
                    {signed(row.change)}
                  </td>
                  <td className={cn(TD, toneClass(row.individual))}>
                    {signed(row.individual)}
                  </td>
                  <td className={cn(TD, toneClass(row.foreign))}>
                    {signed(row.foreign)}
                  </td>
                  <td className={cn(TD, toneClass(row.institution))}>
                    {signed(row.institution)}
                  </td>
                  <td className={TD}>{row.foreignHoldRatio.toFixed(2)}%</td>
                  <td className={cn(TD, "text-muted-foreground")}>
                    {row.volume.toLocaleString("ko-KR")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
          순매수 수량 기준(주). 출처: 네이버 증권
        </p>
      </Card>
      <ShortSellingWidget stockCode={stockCode} />
    </div>
  );
}

/**
 * KRX 정보데이터시스템이 외부 임베드용으로 제공하는 "개별종목 공매도 종합정보" 화면.
 * KRX 데이터 API 는 로그인이 필요해 직접 수집하지 않고 공식 위젯을 그대로 보여준다.
 */
function ShortSellingWidget({ stockCode }: { stockCode: string }) {
  return (
    <section>
      <SectionHeader title="공매도" />
      <Card className="overflow-hidden">
        {/* KRX 위젯은 흰 바탕 전제라 다크 모드에서도 흰 면에 둔다 */}
        <iframe
          title="개별종목 공매도 종합정보"
          src={`https://data.krx.co.kr/comm/srt/srtLoader/index.cmd?screenId=MDCSTAT300&isuCd=${stockCode}`}
          className="block h-[720px] w-full bg-white"
          loading="lazy"
        />
        <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
          공매도 잔고는 T+2 영업일에 공시됩니다. 출처: 한국거래소
        </p>
      </Card>
    </section>
  );
}
