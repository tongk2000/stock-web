'use client';

/**
 * IndexChart
 *
 * 지수 캔들 차트 영역입니다. `/api/market/indices/[code]/candles`의 일봉(최근 3년)을 받아
 * 일·주·월봉으로 묶고, 종목 차트와 같은 `CandleChart`(이동평균선·거래량)로 그립니다.
 * 장중에는 `live`(현재 값·시고저)로 오늘 봉을 덮어 써 헤더 숫자와 차트 끝이 어긋나지 않게 합니다.
 */

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useQuery } from '@tanstack/react-query';
import type { IndicatorOptions } from '@/components/chart/CandleChart';
import type { DomesticIndex, DomesticIndexCode } from '@/lib/market-index';
import type { Candle, CandleType } from '@/types/stock';
import { aggregateCandles } from '@/lib/indicators';
import { MA_PERIODS } from '@/lib/constants';
import { useIsDark } from '@/hooks/useIsDark';
import { EmptyState } from '@/components/ui/card';
import { cn } from '@/lib/utils';

// CandleChart는 마운트 뒤 DOM 크기를 읽어 차트를 만들므로 SSR하지 않는다. 자리 높이는 CandleChart 래퍼와 같게
const CHART_BOX = 'h-[450px] md:h-[590px]';
const CandleChart = dynamic(() => import('@/components/chart/CandleChart'), {
  ssr: false,
  loading: () => <div className={cn(CHART_BOX, 'animate-pulse rounded-lg bg-muted/50')} />,
});

const CANDLE_TYPES: { value: CandleType; label: string }[] = [
  { value: 'daily', label: '일봉' },
  { value: 'weekly', label: '주봉' },
  { value: 'monthly', label: '월봉' },
];

// 지수에는 공매도·신용잔고 패널이 없다. 객체를 모듈에 두어 차트가 다시 만들어지지 않게 한다
const INDICATORS: IndicatorOptions = {
  volume: true,
  ma: [...MA_PERIODS],
  bb: false,
  rsi: false,
  obv: false,
  short: false,
  credit: false,
  tooltip: true,
};

async function fetchCandles(code: DomesticIndexCode): Promise<Candle[]> {
  const res = await fetch(`/api/market/indices/${code}/candles`);
  if (!res.ok) throw new Error(`index candles ${res.status}`);
  return (await res.json()).data as Candle[];
}

/** 일봉 끝에 오늘 값을 얹는다. 같은 날짜 봉이 있으면 종가·고저만 현재 값으로 맞춘다 */
function withLive(candles: Candle[], live: DomesticIndex | undefined): Candle[] {
  if (!live || candles.length === 0) return candles;
  const date = live.tradedAt.slice(0, 10);
  const last = candles[candles.length - 1];
  if (!date || last.date > date) return candles;
  if (last.date === date) {
    const merged: Candle = {
      ...last,
      close: live.value,
      high: Math.max(last.high, live.high ?? live.value, live.value),
      low: Math.min(last.low, live.low ?? live.value, live.value),
    };
    return [...candles.slice(0, -1), merged];
  }
  if (live.open == null || live.high == null || live.low == null) return candles;
  return [
    ...candles,
    { date, open: live.open, high: live.high, low: live.low, close: live.value, volume: live.volume ?? 0 },
  ];
}

export default function IndexChart({
  code,
  live,
}: {
  code: DomesticIndexCode;
  live?: DomesticIndex;
}) {
  const isDark = useIsDark();
  const [candleType, setCandleType] = useState<CandleType>('daily');
  const { data, isPending, isError } = useQuery({
    queryKey: ['index-candles', code],
    queryFn: () => fetchCandles(code),
  });

  // 오늘 봉은 값이 바뀔 때만 다시 만든다(폴링이 같은 값을 주면 차트를 그대로 둔다)
  const liveKey = live ? `${live.tradedAt.slice(0, 10)}|${live.value}|${live.high}|${live.low}` : '';
  const candles = useMemo(
    () => aggregateCandles(withLive(data ?? [], live), candleType),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, liveKey, candleType],
  );

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex gap-0.5 rounded-lg bg-muted p-0.5">
          {CANDLE_TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setCandleType(t.value)}
              className={cn(
                'h-7 rounded-md px-3 text-xs font-medium transition-colors',
                candleType === t.value
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
              aria-pressed={candleType === t.value}
            >
              {t.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">이동평균 5·20·60·120 · 거래량(천주)</p>
      </div>

      {isPending ? (
        <div className={cn(CHART_BOX, 'animate-pulse rounded-lg bg-muted/50')} />
      ) : isError || candles.length === 0 ? (
        <EmptyState className={CHART_BOX}>차트 데이터를 불러오지 못했습니다.</EmptyState>
      ) : (
        <CandleChart candles={candles} indicators={INDICATORS} isDark={isDark} />
      )}
    </div>
  );
}
