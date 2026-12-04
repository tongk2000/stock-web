/**
 * RankingTable
 *
 * 랭킹 페이지에서 공용으로 쓰는 종목 리스트 테이블입니다.
 * 서버 컴포넌트에서 import해 그대로 렌더링할 수 있도록 'use client' 없이 작성됩니다.
 *
 * 컬럼 구성:
 *   순위 | 종목명(코드·시장) | 보조 지표들... | 메트릭(우측)
 *
 * 폭에 따라 모양이 바뀝니다(컨테이너 쿼리, 표가 놓인 칸의 폭 기준):
 *   - 넓은 칸(@2xl, 42rem 이상): 보조 지표가 각자 열이 된다
 *   - 좁은 칸(모바일, 홈·허브의 반쪽 칸): 보조 지표가 종목명 아래 한 줄로 내려간다
 *
 * 행 클릭 시 `/stocks/[code]`로 이동.
 */

import Link from 'next/link';
import { Card, EmptyState } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type Tone = 'up' | 'down' | 'neutral';

export type RankingTableRow = {
  code: string;
  name: string;
  market: 'KOSPI' | 'KOSDAQ';
  metric: string;                 // 포맷팅된 메트릭 문자열 (예: "+12.34%", "1.23조")
  metricTone?: Tone;
  secondary?: { label: string; value: string; tone?: Tone }[];
};

interface Props {
  rows: RankingTableRow[];
  metricHeader: string;           // 메트릭 컬럼 헤더 (예: "거래대금", "등락률")
  emptyMessage?: string;
}

const MARKET_LABEL: Record<RankingTableRow['market'], string> = {
  KOSPI: '코스피',
  KOSDAQ: '코스닥',
};

function toneText(tone: Tone | undefined, neutral: string): string {
  return tone === 'up' ? 'text-up' : tone === 'down' ? 'text-down' : neutral;
}

// 좁을 때는 순위·종목·메트릭 세 칸, 넓을 때는 --ranking-cols(보조 열 포함)
const ROW_GRID =
  'grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 @2xl:[grid-template-columns:var(--ranking-cols)] @2xl:gap-x-4';

export default function RankingTable({
  rows,
  metricHeader,
  emptyMessage = '데이터가 없습니다.',
}: Props) {
  if (rows.length === 0) {
    return (
      <Card>
        <EmptyState>{emptyMessage}</EmptyState>
      </Card>
    );
  }

  // 보조 열 머리는 첫 행의 라벨을 따른다(한 표 안에서는 행마다 같은 순서로 온다)
  const labels = (rows[0].secondary ?? []).map((s) => s.label);
  const gridStyle = {
    '--ranking-cols': `1.75rem minmax(0,1fr) ${labels.map(() => '6.5rem').join(' ')} 7rem`,
  } as React.CSSProperties;

  return (
    <div className="@container">
      <Card className="overflow-hidden">
        <div
          className={cn(
            ROW_GRID,
            'border-b border-border bg-muted/50 py-2 text-xs font-medium text-muted-foreground',
          )}
          style={gridStyle}
        >
          <span className="text-center">#</span>
          <span>종목</span>
          {labels.map((label) => (
            <span key={label} className="hidden text-right @2xl:block">
              {label}
            </span>
          ))}
          <span className="text-right">{metricHeader}</span>
        </div>

        <ul className="divide-y divide-border/70">
          {rows.map((row, idx) => (
            <li key={row.code}>
              <Link
                href={`/stocks/${row.code}`}
                className={cn(ROW_GRID, 'py-2.5 transition-colors hover:bg-accent/60')}
                style={gridStyle}
              >
                <span
                  className={cn(
                    'text-center text-sm tabular-nums',
                    idx < 3 ? 'font-bold text-primary' : 'font-medium text-muted-foreground',
                  )}
                >
                  {idx + 1}
                </span>

                <div className="min-w-0">
                  <div className="flex items-baseline gap-1.5">
                    <span className="truncate text-sm font-medium text-foreground">
                      {row.name}
                    </span>
                    <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                      {row.code}
                    </span>
                    <span className="hidden shrink-0 text-[11px] text-muted-foreground/70 @md:inline">
                      {MARKET_LABEL[row.market] ?? row.market}
                    </span>
                  </div>
                  {row.secondary && row.secondary.length > 0 && (
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-xs text-muted-foreground @2xl:hidden">
                      {row.secondary.map((s) => (
                        <span key={s.label}>
                          {s.label}{' '}
                          <span className={cn('tabular-nums', toneText(s.tone, 'text-foreground/80'))}>
                            {s.value}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {labels.map((label) => {
                  const s = row.secondary?.find((x) => x.label === label);
                  return (
                    <span
                      key={label}
                      className={cn(
                        'hidden text-right text-sm tabular-nums @2xl:block',
                        toneText(s?.tone, 'text-foreground/80'),
                      )}
                    >
                      {s?.value ?? '-'}
                    </span>
                  );
                })}

                <span
                  className={cn(
                    'text-right text-sm font-semibold tabular-nums',
                    toneText(row.metricTone, 'text-foreground'),
                  )}
                >
                  {row.metric}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
