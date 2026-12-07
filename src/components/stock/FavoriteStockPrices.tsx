'use client';

/**
 * FavoriteStockPrices
 *
 * 즐겨찾기한 종목의 최근 주가 현황을 카드 그리드로 보여줍니다.
 * 각 종목의 최신 2개 일봉(KRX)으로 현재가와 등락률을 계산합니다.
 * 카드를 끌어 순서를 바꿉니다(`FavoriteSortable`. 모바일은 길게 누른 뒤 끈다).
 */

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useFavorites } from '@/contexts/FavoritesContext';
import { Card, cardClass } from '@/components/ui/card';
import { formatPercent, formatSigned, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';
import { FavoriteSortable, dragHandleClass } from '@/components/stock/FavoriteSortable';

const POLL_MS = 30_000;

type PriceInfo = {
  close: number;
  change: number;
  changeRate: number;
  date: string;
};

export default function FavoriteStockPrices() {
  const { favorites } = useFavorites();
  const [priceMap, setPriceMap] = useState<Map<string, PriceInfo>>(new Map());
  const [loading, setLoading] = useState(true);

  const codes = useMemo(() => favorites.map((f) => f.code), [favorites]);
  const codesKey = codes.join(',');

  useEffect(() => {
    if (codes.length === 0) {
      setPriceMap(new Map());
      setLoading(false);
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | null = null;
    setLoading(true);

    async function fetchDbPrices() {
      const supabase = createClient();
      const { data } = await supabase
        .from('candles')
        .select('stock_code, date, close')
        .in('stock_code', codes)
        .eq('exchange', 'KRX')
        .eq('candle_type', 'daily')
        .order('date', { ascending: false });

      if (cancelled) return;

      const grouped = new Map<string, { date: string; close: number }[]>();
      for (const row of data ?? []) {
        const list = grouped.get(row.stock_code) ?? [];
        if (list.length < 2) {
          list.push({ date: row.date, close: row.close });
          grouped.set(row.stock_code, list);
        }
      }

      const next = new Map<string, PriceInfo>();
      for (const [code, rows] of grouped) {
        const latest = rows[0];
        const prev = rows[1];
        if (!latest) continue;
        const change = prev ? latest.close - prev.close : 0;
        const changeRate = prev ? (change / prev.close) * 100 : 0;
        next.set(code, { close: latest.close, change, changeRate, date: latest.date });
      }
      if (cancelled) return;
      setPriceMap((prev) => new Map([...next, ...prev]));
    }

    async function fetchLivePrices() {
      try {
        const res = await fetch(`/api/stock/today?codes=${encodeURIComponent(codesKey)}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        const prices = data.prices as Record<string, PriceInfo> | undefined;
        if (!prices) return;
        if (cancelled) return;
        setPriceMap((prev) => new Map([...prev, ...Object.entries(prices)]));
      } catch {
        // keep the latest known prices
      }
    }

    (async () => {
      await fetchDbPrices();
      if (cancelled) return;
      await fetchLivePrices();
      if (cancelled) return;
      setLoading(false);
      timer = setInterval(fetchLivePrices, POLL_MS);
    })();

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, [codes, codesKey]);

  if (favorites.length === 0) {
    return (
      <Card className="flex items-center gap-3 px-4 py-3.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-500/10">
          <Star className="size-4 text-amber-500" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">아직 관심 종목이 없습니다</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <Link href="/rankings" className="font-medium text-primary hover:underline">
              랭킹
            </Link>
            이나 검색에서 종목을 찾아 별표를 누르면 여기에 시세가 모입니다.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <FavoriteSortable
      layout="grid"
      className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4"
      renderItem={(stock, { ref, style, handleProps, isDragging }) => {
        const price = priceMap.get(stock.code);

        return (
          <Link
            key={stock.code}
            ref={ref}
            style={style}
            {...handleProps}
            href={`/stocks/${stock.code}`}
            className={cn(
              cardClass,
              dragHandleClass,
              'block px-3.5 py-3 transition-colors hover:border-foreground/20',
              isDragging && 'cursor-grabbing border-foreground/20 shadow-lg',
            )}
          >
            <div className="flex items-baseline justify-between gap-1.5">
              <span className="truncate text-sm font-semibold text-foreground">
                {stock.name}
              </span>
              <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                {stock.code}
              </span>
            </div>

            {loading ? (
              <div className="space-y-1.5 pt-2">
                <div className="h-5 w-20 animate-pulse rounded bg-muted" />
                <div className="h-3 w-24 animate-pulse rounded bg-muted" />
              </div>
            ) : price ? (
              <>
                <p className="mt-1.5 text-lg font-bold leading-tight tabular-nums text-foreground">
                  {price.close.toLocaleString()}
                  <span className="ml-0.5 text-xs font-medium text-muted-foreground">원</span>
                </p>
                <p
                  className={cn(
                    'mt-0.5 text-xs font-medium tabular-nums',
                    toneClass(price.change, 'text-muted-foreground'),
                  )}
                >
                  {formatSigned(price.change)} ({formatPercent(price.changeRate)})
                </p>
              </>
            ) : (
              <p className="pt-2 text-xs text-muted-foreground">가격 정보 없음</p>
            )}
          </Link>
        );
      }}
    />
  );
}
