/**
 * CompanyInfoSection
 *
 * 종목 상세의 "기업정보" 탭 본문입니다. `/api/stocks/[code]/company-info`에서
 * stocks · v_latest_financials · 캔들 · Naver 보강 데이터를 합쳐 받아 렌더링합니다.
 *
 * 화면은 구역별 카드(기업개요 · 시세 · 주식·지분 · 실적·밸류에이션)에 '항목: 값' 행을 둡니다.
 * 카드 폭이 넓으면 행이 두 칸으로 나뉩니다(컨테이너 쿼리). 맨 아래는 동일업종 비교(`PeerCompare`).
 *
 * 데이터가 비어 있는 셀은 '-'로 표시하고, 부분 응답(축소 select 폴백)도 그대로 표시할 수 있도록
 * 모든 필드를 nullable로 받습니다. 페이지 자체가 SEO 색인 대상이 아니므로 SSR 없이 클라이언트에서 fetch.
 */

'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { Card, SectionHeader } from '@/components/ui/card';
import TabStatus from '@/components/stock/TabStatus';
import PeerCompare from '@/components/stock/PeerCompare';

interface CompanyInfoData {
  // stocks
  description: string | null;
  face_value: number | null;
  listing_date: string | null;
  shares_outstanding: number | null;
  capital: number | null;
  foreign_ownership_ratio: number | null;
  // v_daily_change
  today_close: number | null;
  prev_close: number | null;
  // v_latest_financials
  year: number | null;
  quarter: number | null;
  net_income: number | null;
  market_cap: number | null;
  per: number | null;
  eps: number | null;
  pbr: number | null;
  bps: number | null;
  ev_ebitda: number | null;
  roe: number | null;
  dividend: number | null;
  dividend_yield: number | null;
  credit_balance_ratio: number | null;
  // candles (computed)
  high_5d: number | null;
  low_5d: number | null;
  high_20d: number | null;
  low_20d: number | null;
  high_52w: number | null;
  low_52w: number | null;
}

function fmt(value: number | null | undefined, suffix = ''): string {
  if (value == null) return '-';
  return value.toLocaleString('ko-KR') + suffix;
}

function fmtOk(value: number | null | undefined, decimals = 2, suffix = ''): string {
  if (value == null) return '-';
  return value.toFixed(decimals) + suffix;
}

function fmtAok(value: number | null | undefined, suffix = ''): string {
  // 억 단위
  if (value == null) return '-';
  return Math.round(value / 1e8).toLocaleString('ko-KR') + suffix;
}

function netIncomeMonth(year: number | null, quarter: number | null): string {
  if (!year || !quarter) return '-';
  return `${year}.${String(quarter * 3).padStart(2, '0')}`;
}

interface RowItem {
  label: string;
  value: string;
  /** 등락 색: 상승 `text-up`, 하락 `text-down` */
  color?: 'up' | 'down' | 'default';
  full?: boolean;
}

/** 구역 하나(작은 구역 제목 + 카드 안의 '항목: 값' 행들) */
function InfoGroup({ title, rows }: { title: string; rows: RowItem[] }) {
  return (
    <section className="min-w-0">
      <SectionHeader title={title} />
      {/* 카드 폭이 넓으면(@lg) 두 칸. 첫 줄의 윗선은 -mt-px로 카드 테두리 밑에 숨긴다 */}
      <Card className="@container overflow-hidden">
        <dl className="-mt-px grid grid-cols-1 @lg:grid-cols-2">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-3 border-t border-border/70 px-4 py-2.5 @lg:odd:border-r"
            >
              <dt className="shrink-0 text-sm text-muted-foreground">{row.label}</dt>
              <dd
                className={cn(
                  'min-w-0 truncate text-right text-sm font-medium tabular-nums',
                  row.color === 'up'
                    ? 'text-up'
                    : row.color === 'down'
                      ? 'text-down'
                      : 'text-foreground',
                )}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </Card>
    </section>
  );
}

export default function CompanyInfoSection({ stockCode }: { stockCode: string }) {
  const [data, setData] = useState<CompanyInfoData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`/api/stocks/${stockCode}/company-info`, {
          signal: controller.signal,
        });
        const json = await res.json();

        if (!res.ok) {
          throw new Error(json.error ?? 'load failed');
        }

        setData(json.data ?? null);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setData(null);
        setError('기업정보를 불러오지 못했습니다.');
      } finally {
        if (controller.signal.aborted) return;
        setLoading(false);
      }
    }

    load();

    return () => {
      controller.abort();
    };
  }, [stockCode]);

  if (loading) return <TabStatus text="불러오는 중..." />;

  if (!data || error) return <TabStatus text={error ?? '정보를 불러올 수 없습니다.'} />;

  const priceDir: RowItem['color'] =
    data.today_close != null && data.prev_close != null
      ? data.today_close > data.prev_close
        ? 'up'
        : data.today_close < data.prev_close
          ? 'down'
          : 'default'
      : 'default';

  // 구역별 묶음. 항목과 값 표기는 개편 전 한 장짜리 격자와 같다
  const priceRows: RowItem[] = [
    { label: '현재가', value: fmt(data.today_close, ''), color: priceDir },
    { label: '전일종가', value: fmt(data.prev_close) },
    { label: '5일고가', value: fmt(data.high_5d), color: 'up' },
    { label: '5일저가', value: fmt(data.low_5d), color: 'down' },
    { label: '20일고가', value: fmt(data.high_20d), color: 'up' },
    { label: '20일저가', value: fmt(data.low_20d), color: 'down' },
    { label: '52주 최고', value: fmt(data.high_52w), color: 'up' },
    { label: '52주 최저', value: fmt(data.low_52w), color: 'down' },
  ];

  const shareRows: RowItem[] = [
    { label: '액면가', value: fmt(data.face_value) },
    {
      label: '상장일',
      value: data.listing_date ? data.listing_date.replace(/-/g, '.') : '-',
    },
    { label: '상장주수', value: fmt(data.shares_outstanding) },
    { label: '시가총액(억)', value: fmtAok(data.market_cap) },
    { label: '자본금(억)', value: fmtAok(data.capital) },
    {
      label: '외국인지분율',
      value: data.foreign_ownership_ratio != null ? fmtOk(data.foreign_ownership_ratio, 2, '%') : '-',
    },
    {
      label: '신용잔고비율',
      value: data.credit_balance_ratio != null ? fmtOk(data.credit_balance_ratio, 2, '%') : '-',
    },
  ];

  const valuationRows: RowItem[] = [
    { label: '순이익 기준월', value: netIncomeMonth(data.year, data.quarter) },
    { label: '순이익(억)', value: fmtAok(data.net_income) },
    { label: 'PER', value: data.per != null ? fmtOk(data.per) : '-' },
    { label: 'EPS', value: data.eps != null ? fmt(data.eps, '원') : '-' },
    { label: 'PBR', value: data.pbr != null ? fmtOk(data.pbr) : '-' },
    { label: 'BPS', value: data.bps != null ? fmt(data.bps, '원') : '-' },
    { label: 'EV/EBITDA', value: data.ev_ebitda != null ? fmtOk(data.ev_ebitda) : '-' },
    { label: 'ROE', value: data.roe != null ? fmtOk(data.roe, 2, '%') : '-' },
    { label: '배당금', value: data.dividend != null ? fmt(data.dividend, '원') : '-' },
    {
      label: '배당수익률',
      value: data.dividend_yield != null ? fmtOk(data.dividend_yield, 2, '%') : '-',
    },
  ];

  return (
    <div className="@container space-y-6">
      {data.description && (
        <section>
          <SectionHeader title="기업개요" />
          <Card className="px-4 py-3.5">
            <p className="text-sm leading-relaxed text-foreground">{data.description}</p>
          </Card>
        </section>
      )}

      <div className="grid gap-6 @3xl:grid-cols-2">
        <InfoGroup title="시세" rows={priceRows} />
        <InfoGroup title="주식·지분" rows={shareRows} />
      </div>

      <InfoGroup title="실적·밸류에이션" rows={valuationRows} />

      <PeerCompare code={stockCode} />
    </div>
  );
}
