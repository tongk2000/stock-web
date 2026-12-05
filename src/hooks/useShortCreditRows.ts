/**
 * 종목 차트의 공매도(short_sales)·신용잔고(credit_balances) 행을 그 패널이 켜졌을 때만 종목별로 읽고
 * 봉 날짜에 맞춘 점(`shortPoints`, `creditPoints`)으로 바꾸는 훅.
 */

'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  alignCreditBalances, alignShortSales, normalizeCreditBalances, normalizeShortSales,
} from '@/lib/short-credit';
import type { Candle, CandleType, CreditBalance, ShortSale } from '@/types/stock';
import type { IndicatorOptions } from '@/components/chart/CandleChart';

/** 공매도 fetch → 신용 fetch effect를 이 순서로 선언한다. 꺼진 패널의 점은 undefined */
export function useShortCreditRows(
  code: string,
  indicators: IndicatorOptions,
  candles: Candle[],
  candleType: CandleType,
) {
  // 공매도·신용잔고 행. 종목이 바뀌면 옛 종목 행을 쓰지 않도록 code를 같이 둔다
  const [shortRows, setShortRows] = useState<{ code: string; rows: ShortSale[] } | null>(null);
  const [creditRows, setCreditRows] = useState<{ code: string; rows: CreditBalance[] } | null>(null);

  // 공매도 행 fetch — 패널이 켜졌을 때만, 종목마다 한 번 (최대 약 1년치라 PostgREST 1000행 제한 안)
  useEffect(() => {
    if (!indicators.short || shortRows?.code === code) return;
    let cancelled = false;
    createClient()
      .from('short_sales')
      .select('date, short_volume, short_value, short_volume_ratio, short_value_ratio')
      .eq('stock_code', code)
      .order('date', { ascending: true })
      .then(({ data, error }) => {
        if (cancelled) return;
        setShortRows({ code, rows: error || !data ? [] : normalizeShortSales(data) });
      });
    return () => { cancelled = true; };
  }, [code, indicators.short, shortRows?.code]);

  // 신용잔고 행 fetch — 패널이 켜졌을 때만, 종목마다 한 번
  useEffect(() => {
    if (!indicators.credit || creditRows?.code === code) return;
    let cancelled = false;
    createClient()
      .from('credit_balances')
      .select('date, loan_balance_shares, loan_balance_amount, loan_balance_rate, loan_new_shares, loan_repay_shares, lend_balance_shares')
      .eq('stock_code', code)
      .order('date', { ascending: true })
      .then(({ data, error }) => {
        if (cancelled) return;
        setCreditRows({ code, rows: error || !data ? [] : normalizeCreditBalances(data) });
      });
    return () => { cancelled = true; };
  }, [code, indicators.credit, creditRows?.code]);

  // 봉 날짜에 맞춘 패널 점. 꺼져 있으면 undefined → CandleChart의 고정 빈 배열(차트 재생성 방지)
  const shortPoints = useMemo(
    () => indicators.short && shortRows?.code === code
      ? alignShortSales(shortRows.rows, candles, candleType)
      : undefined,
    [indicators.short, shortRows, code, candles, candleType],
  );
  const creditPoints = useMemo(
    () => indicators.credit && creditRows?.code === code
      ? alignCreditBalances(creditRows.rows, candles, candleType)
      : undefined,
    [indicators.credit, creditRows, code, candles, candleType],
  );

  return { shortPoints, creditPoints };
}
