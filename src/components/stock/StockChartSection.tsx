/**
 * StockChartSection
 *
 * 종목 상세 페이지의 차트 영역 전체를 담당하는 클라이언트 컴포넌트입니다.
 *
 * 구성:
 *   1. 현재가 줄 (큰 숫자, 등락 폭·률, 기준일·15분 지연)
 *   2. 차트 카드(Card 한 장)
 *      - 도구 줄: 거래소 전환 · 봉 타입 전환 · 지표 설정 버튼. 카드 폭이 넓으면 한 줄,
 *        좁으면(@container @lg 미만) 거래소·지표 설정 / 봉 타입 두 줄
 *      - 지표 설정 패널(오버레이 · 하단지표 토글)
 *      - CandleChart (dynamic import, SSR 비활성화)
 *   3. 메모 모달 (차트 캔들 클릭 시 열림)
 *
 * 데이터 흐름:
 *   - Supabase에서 일봉(KRX/NXT) fetch → 통합 시 mergeCandles로 합산
 *   - 봉 타입 변경 시 aggregateCandles로 주봉/월봉 집계
 *   - 보조지표 설정은 localStorage에 저장/복원 (hydration 불일치 방지)
 *   - 공매도(short_sales)·신용잔고(credit_balances)는 그 패널이 켜졌을 때만 종목별로 읽고,
 *     lib/short-credit.ts로 봉 날짜에 맞춰 CandleChart에 넘긴다
 *
 * 메모:
 *   - 로그인 유저만 차트 날짜 클릭으로 메모 작성 가능
 *   - Supabase chart_memos 테이블에 upsert/delete
 *   - 낙관적 업데이트로 즉시 반영
 *
 * 나눈 곳: 메모 상태·저장·삭제 hooks/useChartMemos.ts, 공매도·신용 hooks/useShortCreditRows.ts,
 *   도구 줄 ChartToolbar.tsx, 메모 모달 ChartMemoModal.tsx, KRX·NXT 합산 lib/candles.ts
 */

'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { formatPercent, formatSigned, toneClass } from '@/lib/format';
import { Card } from '@/components/ui/card';
import { useIsDark } from '@/hooks/useIsDark';
import { aggregateCandles } from '@/lib/indicators';
import { mergeCandles } from '@/lib/candles';
import { mergeStoredSettings } from '@/lib/stored-settings';
import { STORAGE_KEYS } from '@/lib/constants';
import { useTodayCandle, isMarketOpen } from '@/hooks/useTodayCandle';
import { useChartMemos } from '@/hooks/useChartMemos';
import { useShortCreditRows } from '@/hooks/useShortCreditRows';
import ChartToolbar, { type ExchangeType } from '@/components/stock/ChartToolbar';
import ChartMemoModal from '@/components/stock/ChartMemoModal';
import type { Candle, CandleType } from '@/types/stock';
import type { IndicatorOptions } from '@/components/chart/CandleChart';

const CandleChart = dynamic(() => import('@/components/chart/CandleChart'), {
  ssr: false,
  loading: () => <div className="h-[450px] md:h-[590px] w-full animate-pulse rounded-lg bg-muted" />,
});

const STORAGE_KEY = STORAGE_KEYS.INDICATORS;

const DEFAULT_INDICATORS: IndicatorOptions = {
  volume: true,
  ma: [5, 20, 60, 120],
  bb: false,
  rsi: false,
  obv: false,
  short: false,
  credit: false,
  tooltip: true,
};

function loadIndicators(): IndicatorOptions {
  if (typeof window === 'undefined') return DEFAULT_INDICATORS;
  try {
    return mergeStoredSettings(DEFAULT_INDICATORS, localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_INDICATORS;
  }
}

interface Props {
  code: string;
}

export default function StockChartSection({ code }: Props) {
  const { signInWithGoogle } = useAuth();
  const isDark = useIsDark();
  const [exchange, setExchange] = useState<ExchangeType>('통합');
  const [candleType, setCandleType] = useState<CandleType>('daily');
  const [allCandles, setAllCandles] = useState<Candle[]>([]);
  const todayCandle = useTodayCandle(code);

  const allCandlesWithToday = useMemo(() => {
    if (!todayCandle) return allCandles;
    const last = allCandles[allCandles.length - 1];
    if (last?.date === todayCandle.date) {
      return [...allCandles.slice(0, -1), todayCandle];
    }
    return [...allCandles, todayCandle];
  }, [allCandles, todayCandle]);

  const candles = useMemo(() => aggregateCandles(allCandlesWithToday, candleType), [allCandlesWithToday, candleType]);

  const [loading, setLoading] = useState(true);
  const [indicators, setIndicators] = useState<IndicatorOptions>(DEFAULT_INDICATORS);
  const [showIndicators, setShowIndicators] = useState(false);
  // localStorage 복원이 완료됐는지 추적 — 복원 전에 DEFAULT로 덮어쓰는 것을 방지
  const [initialized, setInitialized] = useState(false);

  // ── 메모 상태 (불러오기 effect와 handleDateClick은 아래) ─────────────────────────
  // effect 순서를 원래대로 두려고 유저 ID 확인 effect가 든 이 훅을 지표 복원 effect보다 먼저 부른다
  const {
    userId, memoRecord, setMemoRecord, memosMap, selectedDate, setSelectedDate, memoInput, setMemoInput,
    saveMemo, deleteMemo,
  } = useChartMemos(code);
  const topInfoRef = useRef<HTMLDivElement>(null);

  // hydration 후 localStorage 복원 (SSR 불일치 방지)
  useEffect(() => {
    setIndicators(loadIndicators());
    setInitialized(true);
  }, []);

  // 종목/유저 변경 시 Supabase에서 메모 불러오기
  useEffect(() => {
    setMemoRecord({});
    setSelectedDate(null);
    setMemoInput('');
    if (!userId) return;
    const supabase = createClient();
    supabase
      .from('chart_memos')
      .select('date, content')
      .eq('stock_code', code)
      .eq('user_id', userId)
      .then(({ data }) => {
        if (!data) return;
        const record: Record<string, string> = {};
        for (const note of data) record[note.date] = note.content;
        setMemoRecord(record);
      });
  }, [code, userId]);

  // 초기화 완료 후에만 저장 (마운트 직후 DEFAULT로 덮어쓰는 버그 방지)
  useEffect(() => {
    if (!initialized) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(indicators));
  }, [initialized, indicators]);

  // 캔들 데이터 fetch
  useEffect(() => {
    setLoading(true);
    const supabase = createClient();

    async function fetchCandles() {
      if (exchange === '통합') {
        const [krxRes, nxtRes] = await Promise.all([
          supabase
            .from('candles')
            .select('date, open, high, low, close, volume')
            .eq('stock_code', code)
            .eq('exchange', 'KRX')
            .eq('candle_type', 'daily')
            .order('date', { ascending: true }),
          supabase
            .from('candles')
            .select('date, open, high, low, close, volume')
            .eq('stock_code', code)
            .eq('exchange', 'NXT')
            .eq('candle_type', 'daily')
            .order('date', { ascending: true }),
        ]);
        setAllCandles(mergeCandles(krxRes.data ?? [], nxtRes.data ?? []));
      } else {
        const { data } = await supabase
          .from('candles')
          .select('date, open, high, low, close, volume')
          .eq('stock_code', code)
          .eq('exchange', exchange)
          .eq('candle_type', 'daily')
          .order('date', { ascending: true });
        setAllCandles(data ?? []);
      }
      setLoading(false);
    }

    fetchCandles();
  }, [code, exchange]);

  // 공매도·신용잔고 행 fetch effect 둘과 봉 날짜에 맞춘 패널 점
  const { shortPoints, creditPoints } = useShortCreditRows(code, indicators, candles, candleType);

  // ── 메모 핸들러 ───────────────────────────────────────────────────────────────
  const handleDateClick = useCallback((date: string) => {
    if (!userId) {
      signInWithGoogle();
      return;
    }
    setMemoInput(memoRecord[date] ?? '');
    setSelectedDate(date);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memoRecord, userId, signInWithGoogle]);

  function toggleMA(period: number) {
    setIndicators((prev) => ({
      ...prev,
      ma: prev.ma.includes(period) ? prev.ma.filter((p) => p !== period) : [...prev.ma, period],
    }));
  }

  function toggleFlag(key: keyof Omit<IndicatorOptions, 'ma'>) {
    setIndicators((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const latest = candles[candles.length - 1];
  const prev = candles[candles.length - 2];
  const change = latest && prev ? latest.close - prev.close : null;
  const changeRate = change !== null && prev ? (change / prev.close) * 100 : null;
  const isLiveCandle = todayCandle !== null && latest?.date === todayCandle.date;

  return (
    <div>
      {/* 현재가 줄 */}
      <div className="mb-4">
        {loading ? (
          <div className="space-y-2">
            <div className="h-9 w-56 animate-pulse rounded-md bg-muted" />
            <div className="h-3.5 w-32 animate-pulse rounded-md bg-muted" />
          </div>
        ) : latest ? (
          <>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <span className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
                {latest.close.toLocaleString()}
                <span className="ml-0.5 text-xl font-semibold">원</span>
              </span>
              {change !== null && changeRate !== null && (
                <span className={cn('text-base font-semibold tabular-nums', toneClass(change))}>
                  {formatSigned(change)} ({formatPercent(changeRate)})
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
              <span className="tabular-nums">{latest.date} 기준</span>
              {isLiveCandle && (
                <span className="flex items-center gap-1.5">
                  {isMarketOpen() && (
                    <span
                      aria-hidden
                      className="inline-block size-1.5 animate-pulse rounded-full bg-emerald-500"
                    />
                  )}
                  15분 지연
                </span>
              )}
            </div>
          </>
        ) : null}
      </div>

      {/* 인포바 (툴팁 off 시 차트 카드 밖, 위에 표시. 보이기·내용은 CandleChart가 정한다) */}
      <div
        ref={topInfoRef}
        style={{ display: 'none' }}
        className="mb-2 flex flex-col gap-0.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-foreground"
      />

      {/* 차트 영역 */}
      <Card className="p-1.5 sm:p-4">
        {/* 도구 줄. 카드 폭이 좁으면(@lg 미만) 거래소·지표 설정 / 봉 타입 두 줄, 넓으면 한 줄 */}
        <ChartToolbar
          exchange={exchange}
          setExchange={setExchange}
          candleType={candleType}
          setCandleType={setCandleType}
          showIndicators={showIndicators}
          setShowIndicators={setShowIndicators}
          indicators={indicators}
          toggleMA={toggleMA}
          toggleFlag={toggleFlag}
        />

        {/* 차트 */}
        {loading ? (
          <div className="h-[450px] md:h-[590px] w-full animate-pulse rounded-lg bg-muted" />
        ) : candles.length > 0 ? (
          <CandleChart
            candles={candles}
            indicators={indicators}
            isDark={isDark}
            memos={memosMap}
            onDateClick={handleDateClick}
            topInfoRef={topInfoRef}
            shortSales={shortPoints}
            credit={creditPoints}
          />
        ) : (
          <div className="flex h-[400px] items-center justify-center text-sm text-muted-foreground">
            {exchange} 데이터가 없습니다.
          </div>
        )}
      </Card>

      {/* ── 메모 모달 ────────────────────────────────────────────────────────────── */}
      {selectedDate && (
        <ChartMemoModal
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
          memoInput={memoInput}
          setMemoInput={setMemoInput}
          memoRecord={memoRecord}
          saveMemo={saveMemo}
          deleteMemo={deleteMemo}
        />
      )}

    </div>
  );
}
