/**
 * FinanceSection
 *
 * 종목 상세의 "재무" 탭 본문입니다. `/api/stocks/[code]/finance`의 연간·분기 실적을
 * 위에는 매출액·영업이익·당기순이익 묶음 막대 그래프(CSS 높이, 적자는 기준선 아래, 추정 기간은 옅게),
 * 아래에는 항목×기간 표(첫 열 고정, 좁으면 카드 안에서 가로 스크롤)로 보여줍니다.
 * 연간/분기는 구역 안 작은 전환으로 고르고, 전환해도 전환 줄은 그대로 둡니다.
 */

'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import type { FinanceData, FinancePeriod, FinanceRow, FinanceUnit } from '@/lib/stock-finance';
import TabStatus from '@/components/stock/TabStatus';
import { Card } from '@/components/ui/card';

const PERIODS: { value: FinancePeriod; label: string }[] = [
  { value: 'annual', label: '연간' },
  { value: 'quarter', label: '분기' },
];

/** 막대로 그릴 항목과 색. 순서가 묶음 안의 막대 순서 */
const BAR_SERIES = [
  { title: '매출액', bar: 'bg-foreground/25', label: '매출액' },
  { title: '영업이익', bar: 'bg-primary', label: '영업이익' },
  { title: '당기순이익', bar: 'bg-primary/50', label: '당기순이익' },
] as const;

/** 막대 영역 높이(px)와, 값 글자를 놓으려고 위·아래에 비워 두는 높이(세로 글자 한 줄 길이) */
const PLOT_H = 120;
const LABEL_H = 60;

/** 표에서 앞 줄과 구분선을 긋는 항목(손익 → 비율 → 주당 지표) */
const GROUP_START = new Set(['영업이익률', 'EPS']);

// 표 칸 공통 모양. 숫자 칸은 오른쪽 정렬, 양 끝 칸은 카드 안쪽 여백에 맞춘다
const TH = 'px-3 py-2 text-right font-medium whitespace-nowrap last:pr-4';
const TD = 'px-3 py-2.5 text-right whitespace-nowrap last:pr-4';
// 첫 열은 가로 스크롤해도 남는다. 불투명해야 아래로 지나가는 칸이 비치지 않는다
const STICKY = 'sticky left-0 z-10 pl-4 text-left';

// 넓은 칸에서의 막대 폭·간격과 값 글자 방향(가로). 좁은 칸은 가는 막대에 세로 글자
const WIDE_FEW = {
  bar: '@2xl:w-12',
  gap: '@2xl:gap-1.5',
  label: '@2xl:rotate-0 @2xl:[writing-mode:horizontal-tb]',
};
const WIDE_MANY = {
  bar: '@4xl:w-11',
  gap: '@4xl:gap-1',
  label: '@4xl:rotate-0 @4xl:[writing-mode:horizontal-tb]',
};

/** 억원 → "1,234억" / "12.3조". 10,000억 이상이면 조 */
function formatEok(eok: number): string {
  const abs = Math.abs(eok);
  const sign = eok < 0 ? '-' : '';
  if (abs >= 10000) return `${sign}${(abs / 10000).toFixed(1).replace(/\.0$/, '')}조`;
  return `${sign}${Math.round(abs).toLocaleString('ko-KR')}억`;
}

function formatValue(value: number | null, unit: FinanceUnit): string {
  if (value === null) return '-';
  const decimals = unit === '억원' || unit === '원' ? 0 : 2;
  return value.toLocaleString('ko-KR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/** 종목·기간이 바뀌면 이전 응답은 버리고(요청 키가 다르면 로딩) 새로 읽는다 */
function useFinance(stockCode: string, period: FinancePeriod) {
  const requestKey = `${stockCode}:${period}`;
  const [result, setResult] = useState<{ key: string; data: FinanceData | null }>({ key: '', data: null });

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/stocks/${stockCode}/finance?period=${period}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? 'load failed');
        setResult({ key: `${stockCode}:${period}`, data: json.data as FinanceData });
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setResult({ key: `${stockCode}:${period}`, data: null });
      });

    return () => controller.abort();
  }, [stockCode, period]);

  const loading = result.key !== requestKey;
  return { data: loading ? null : result.data, loading, error: !loading && result.data === null };
}

export default function FinanceSection({ stockCode }: { stockCode: string }) {
  const [period, setPeriod] = useState<FinancePeriod>('annual');
  const { data, loading, error } = useFinance(stockCode, period);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {period === 'annual' ? '연간 실적' : '분기 실적'}
        </p>
        <div className="flex gap-0.5 rounded-lg bg-muted p-0.5">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPeriod(p.value)}
              aria-pressed={period === p.value}
              className={cn(
                'h-7 rounded-md px-3 text-xs font-medium transition-colors',
                period === p.value
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <TabStatus text="불러오는 중..." />
      ) : error || !data ? (
        <TabStatus text="재무 정보를 불러오지 못했습니다." />
      ) : data.periods.length === 0 || data.rows.length === 0 ? (
        <TabStatus text="재무 정보가 없습니다." />
      ) : (
        <>
          <ResultChart data={data} period={period} />
          <FinanceTable data={data} />
          <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">
            단위: 억원, %, 원, 배 · 연결 기준 · (E)는 증권사 추정치 평균
          </p>
        </>
      )}
    </div>
  );
}

/** 매출액·영업이익·당기순이익 기간별 묶음 막대. 값 글자는 막대 끝에 세로로 쓴다(좁은 칸에서도 겹치지 않게) */
function ResultChart({ data, period }: { data: FinanceData; period: FinancePeriod }) {
  const series = BAR_SERIES.map((s) => ({ ...s, row: data.rows.find((r) => r.title === s.title) })).filter(
    (s): s is typeof s & { row: FinanceRow } => Boolean(s.row),
  );
  const values = series.flatMap((s) => s.row.values).filter((v): v is number => v !== null);
  const maxPos = Math.max(0, ...values);
  const maxNeg = Math.max(0, ...values.map((v) => -v));
  const range = maxPos + maxNeg;
  if (series.length === 0 || range === 0) return null;

  const hasNeg = maxNeg > 0;
  // 기간이 적으면(연간) 더 좁은 칸부터, 많으면(분기) 넓은 칸에서만 굵은 막대와 가로 값 글자를 쓴다
  const wide = data.periods.length <= 4 ? WIDE_FEW : WIDE_MANY;
  const posH = (PLOT_H * maxPos) / range;
  const baseline = LABEL_H + posH; // 위에서 기준선까지
  const totalH = LABEL_H + PLOT_H + (hasNeg ? LABEL_H : 0);

  return (
    <Card className="@container p-4">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {series.map((s) => (
          <span key={s.title} className="flex items-center gap-1.5">
            <span className={cn('size-2.5 rounded-sm', s.bar)} aria-hidden />
            {s.label}
          </span>
        ))}
        {data.periods.some((p) => p.isEstimate) && (
          <span>(E) 추정은 옅게</span>
        )}
      </div>

      <div
        role="img"
        aria-label={`${period === 'annual' ? '연간' : '분기'} 매출액·영업이익·당기순이익 막대 그래프`}
        className="relative"
        style={{ height: totalH }}
      >
        <div className="absolute inset-x-0 border-t border-border" style={{ top: baseline }} aria-hidden />
        <div className="relative flex h-full">
          {data.periods.map((p, i) => (
            <div key={p.key} className={cn('relative flex h-full flex-1 justify-center gap-0.5', wide.gap)}>
              {series.map((s) => {
                const v = s.row.values[i];
                if (v === null || v === undefined) return <div key={s.title} className={cn('w-3.5 @md:w-6', wide.bar)} />;
                const h = v === 0 ? 0 : Math.max(2, (Math.abs(v) / range) * PLOT_H);
                const positive = v >= 0;
                return (
                  <div key={s.title} className={cn('relative h-full w-3.5 @md:w-6', wide.bar)}>
                    <div
                      className={cn('absolute inset-x-0 rounded-sm', s.bar, p.isEstimate && 'opacity-50')}
                      style={positive ? { bottom: totalH - baseline, height: h } : { top: baseline, height: h }}
                    />
                    <span
                      className={cn(
                        'absolute left-1/2 -translate-x-1/2 rotate-180 whitespace-nowrap text-[11px] leading-none tabular-nums [writing-mode:vertical-rl]',
                        wide.label,
                        positive ? 'text-muted-foreground' : 'text-down',
                      )}
                      style={positive ? { bottom: totalH - baseline + h + 3 } : { top: baseline + h + 3 }}
                    >
                      {formatEok(v)}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-1.5 flex border-t border-border/70 pt-1.5">
        {data.periods.map((p) => (
          <div key={p.key} className="flex-1 text-center text-[11px] tabular-nums text-muted-foreground">
            {p.label}
            {p.isEstimate && <span className="ml-0.5 text-foreground/70">(E)</span>}
          </div>
        ))}
      </div>
    </Card>
  );
}

/** 항목×기간 표. 추정 기간 열은 머리에 (E)와 옅은 배경 */
function FinanceTable({ data }: { data: FinanceData }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm tabular-nums">
          <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className={cn(TH, STICKY, 'bg-[color-mix(in_oklab,var(--muted)_50%,var(--card))]')}>항목</th>
              {data.periods.map((p) => (
                <th key={p.key} className={cn(TH, p.isEstimate && 'bg-muted/60')}>
                  {p.label}
                  {p.isEstimate && <span className="ml-0.5 text-foreground/70">(E)</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {data.rows.map((row) => (
              <tr key={row.title} className={cn(GROUP_START.has(row.title) && 'border-t-2 border-border')}>
                <td className={cn(TD, STICKY, 'bg-card font-medium text-foreground')}>
                  {row.title}
                  {row.unit && <span className="ml-1 text-[11px] font-normal text-muted-foreground">{row.unit}</span>}
                </td>
                {row.values.map((v, i) => (
                  <td
                    key={data.periods[i].key}
                    className={cn(TD, data.periods[i].isEstimate && 'bg-muted/40', v !== null && v < 0 && 'text-down')}
                  >
                    {formatValue(v, row.unit)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
