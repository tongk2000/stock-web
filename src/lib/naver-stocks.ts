/**
 * 네이버 증권의 실시간 종목 목록(거래대금·상승·하락·시총·인기 검색 상위), 업종·테마, 주요 뉴스.
 *
 * 순수 함수(`parseLiveStock`, `parseStockGroup`, `parseMarketNews`, `liveToRankingRows`)와
 * 서버 조회 함수(`fetchLiveStocks`, `fetchStockGroups`, `fetchStockGroupDetail`, `fetchMarketNews`)가
 * 함께 있습니다. 조회는 네이버를 직접 부르니 서버(페이지·Route Handler)에서만 씁니다.
 *
 * DB의 랭킹 뷰(`lib/rankings.ts`)는 일봉 수집 뒤에야 바뀌지만 여기 값은 장중에도 움직입니다.
 */

import type { RankingTableRow } from '@/components/stock/RankingTable';
import { fetchNaverJson } from '@/lib/naver';
import { formatKRWCompact, formatNumber, formatPercent } from '@/lib/format';
import { decodeHtmlEntities, parseFloat0 } from '@/lib/parsers';

/** 실시간 목록의 정렬 기준 */
export type LiveSort = 'value' | 'up' | 'down' | 'marketCap' | 'popular' | 'volume';

/** 정렬 기준 → 네이버 경로 조각 */
const SORT_PATH: Record<LiveSort, string> = {
  value: 'priceTop',
  up: 'up',
  down: 'down',
  marketCap: 'marketValue',
  popular: 'searchTop',
  volume: 'quantTop',
};

/** 한 번에 받는 최대 행 수(네이버가 더 큰 값은 400으로 거절한다) */
const MAX_PAGE_SIZE = 100;
/** 이 수까지는 한 쪽(100행)만 받는다. 넘으면 두 쪽 */
const LIVE_SINGLE_PAGE_LIMIT = 25;
/** 시세 목록 캐시(초). 장중 값이라 짧게 */
const LIST_REVALIDATE = 30;

export type GroupKind = 'industry' | 'theme';

/** 실시간 목록의 종목 한 줄 */
export interface LiveStock {
  code: string;
  name: string;
  market: 'KOSPI' | 'KOSDAQ';
  price: number;
  change: number;
  /** 등락률(%) */
  changeRate: number;
  volume: number;
  /** 거래대금(원) */
  tradingValue: number;
  /** 시가총액(원). 없으면 null */
  marketCap: number | null;
  /** 보통주·우선주면 true. ETF·ETN 등은 false(우리 종목 상세에 없다) */
  isStock: boolean;
}

/** 업종·테마 한 줄 */
export interface StockGroup {
  no: number;
  name: string;
  /** 평균 등락률(%) */
  changeRate: number;
  total: number;
  up: number;
  down: number;
  flat: number;
}

export interface StockGroupDetail {
  group: StockGroup;
  stocks: LiveStock[];
  /** 테마 설명(업종에는 없다) */
  description: string | null;
  /** 종목이 이 테마에 든 이유(종목코드 → 한 줄). 업종에는 없다 */
  reasons: Record<string, string>;
}

export interface MarketNewsItem {
  id: string;
  title: string;
  summary: string;
  press: string;
  /** ISO 시각(KST) */
  publishedAt: string;
  imageUrl: string | null;
  url: string;
}

// ── 네이버 응답 모양 ───────────────────────────────────────────────

type NaverLiveStock = {
  itemCode?: string;
  stockName?: string;
  stockEndType?: string;
  sosok?: string;
  closePriceRaw?: string;
  compareToPreviousClosePriceRaw?: string;
  fluctuationsRatio?: string;
  accumulatedTradingVolumeRaw?: string;
  accumulatedTradingValueRaw?: string;
  marketValueRaw?: string;
};

type NaverStockList = { stocks?: NaverLiveStock[]; totalCount?: number };

type NaverGroup = {
  no?: number;
  name?: string;
  totalCount?: number;
  changeRate?: string;
  riseCount?: number;
  fallCount?: number;
  steadyCount?: number;
};

type NaverGroupList = { groups?: NaverGroup[]; totalCount?: number };

type NaverGroupDetail = NaverStockList & {
  groupInfo?: NaverGroup;
  themeDescription?: string;
  themeItemInfoMap?: Record<string, string>;
};

type NaverNews = {
  oid?: string;
  aid?: string;
  tit?: string;
  subcontent?: string;
  ohnm?: string;
  dt?: string;
  thumbUrl?: string;
};

// ── 순수 함수 ─────────────────────────────────────────────────────

/** "195100" 같은 Raw 숫자 문자열을 숫자로. 없거나 못 읽으면 null */
function rawNumber(value: string | undefined): number | null {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** 목록의 종목 한 줄을 정규화한다. 코드·이름·현재가가 없으면 null */
export function parseLiveStock(raw: NaverLiveStock | null | undefined): LiveStock | null {
  const price = rawNumber(raw?.closePriceRaw);
  if (!raw?.itemCode || !raw.stockName || price == null) return null;
  return {
    code: raw.itemCode,
    name: raw.stockName,
    // sosok: "0" 코스피, "1" 코스닥
    market: raw.sosok === '1' ? 'KOSDAQ' : 'KOSPI',
    price,
    change: rawNumber(raw.compareToPreviousClosePriceRaw) ?? 0,
    changeRate: parseFloat0(raw.fluctuationsRatio),
    volume: rawNumber(raw.accumulatedTradingVolumeRaw) ?? 0,
    tradingValue: rawNumber(raw.accumulatedTradingValueRaw) ?? 0,
    marketCap: rawNumber(raw.marketValueRaw),
    isStock: raw.stockEndType === 'stock',
  };
}

/** 업종·테마 한 줄을 정규화한다. 번호·이름이 없으면 null */
export function parseStockGroup(raw: NaverGroup | null | undefined): StockGroup | null {
  if (raw?.no == null || !raw.name) return null;
  return {
    no: raw.no,
    name: raw.name,
    changeRate: parseFloat0(raw.changeRate),
    total: raw.totalCount ?? 0,
    up: raw.riseCount ?? 0,
    down: raw.fallCount ?? 0,
    flat: raw.steadyCount ?? 0,
  };
}

/** "20261204134015" → "2026-12-04T13:40:15+09:00". 모양이 다르면 빈 문자열 */
function newsTimeToIso(dt: string | undefined): string {
  if (!dt || !/^\d{12,14}$/.test(dt)) return '';
  const sec = dt.length >= 14 ? dt.slice(12, 14) : '00';
  return `${dt.slice(0, 4)}-${dt.slice(4, 6)}-${dt.slice(6, 8)}T${dt.slice(8, 10)}:${dt.slice(10, 12)}:${sec}+09:00`;
}

/** 주요 뉴스 한 건을 정규화한다. 기사 주소를 만들 수 없으면(oid·aid 없음) null */
export function parseMarketNews(raw: NaverNews | null | undefined): MarketNewsItem | null {
  if (!raw?.oid || !raw.aid || !raw.tit) return null;
  return {
    id: `${raw.oid}-${raw.aid}`,
    title: decodeHtmlEntities(raw.tit),
    summary: decodeHtmlEntities(raw.subcontent ?? '').trim(),
    press: raw.ohnm ?? '',
    publishedAt: newsTimeToIso(raw.dt),
    imageUrl: raw.thumbUrl || null,
    url: `https://n.news.naver.com/mnews/article/${raw.oid}/${raw.aid}`,
  };
}

function tone(value: number): 'up' | 'down' | 'neutral' {
  return value > 0 ? 'up' : value < 0 ? 'down' : 'neutral';
}

/** 랭킹 표의 메트릭 열로 무엇을 보일지 */
export type LiveMetric = 'value' | 'changeRate' | 'marketCap' | 'volume';

/**
 * 실시간 종목을 `RankingTable` 행으로 바꾼다. 메트릭 열에 고른 값이 가고
 * 나머지(현재가, 등락률, 거래대금)는 보조 열이 된다.
 */
export function liveToRankingRows(stocks: LiveStock[], metric: LiveMetric): RankingTableRow[] {
  return stocks.map((s) => {
    const price = { label: '현재가', value: `${formatNumber(s.price)}원` };
    const rate = { label: '등락', value: formatPercent(s.changeRate), tone: tone(s.changeRate) };
    const value = { label: '거래대금', value: formatKRWCompact(s.tradingValue) };
    const base = { code: s.code, name: s.name, market: s.market };

    switch (metric) {
      case 'changeRate':
        return {
          ...base,
          metric: formatPercent(s.changeRate),
          metricTone: tone(s.changeRate),
          secondary: [price, value],
        };
      case 'marketCap':
        return { ...base, metric: formatKRWCompact(s.marketCap), metricTone: 'neutral', secondary: [price, rate] };
      case 'volume':
        return { ...base, metric: formatNumber(s.volume), metricTone: 'neutral', secondary: [price, rate] };
      default:
        return { ...base, metric: formatKRWCompact(s.tradingValue), metricTone: 'neutral', secondary: [price, rate] };
    }
  });
}

// ── 조회(서버) ────────────────────────────────────────────────────

/**
 * 실시간 종목 목록 상위 `limit`개(ETF·ETN은 뺀다). 실패하거나 한 줄도 없으면 null.
 * 인기 검색(`popular`)은 네이버가 코스피·코스닥을 가르지 않는다.
 */
export async function fetchLiveStocks(sort: LiveSort, limit: number): Promise<LiveStock[] | null> {
  // 거래대금·거래량 상위에는 ETF가 많이 섞인다. 걸러 내고도 limit개가 남도록 넉넉히 받는다
  const pages = limit > LIVE_SINGLE_PAGE_LIMIT ? 2 : 1;
  const results = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      fetchNaverJson<NaverStockList>(
        `/stocks/${SORT_PATH[sort]}/all?page=${i + 1}&pageSize=${MAX_PAGE_SIZE}`,
        LIST_REVALIDATE,
      ),
    ),
  );
  if (!results[0]?.stocks) return null;
  const stocks = results
    .flatMap((r) => r?.stocks ?? [])
    .map(parseLiveStock)
    .filter((s): s is LiveStock => s !== null && s.isStock)
    .slice(0, limit);
  return stocks.length > 0 ? stocks : null;
}

/** 업종 또는 테마 전체(등락률 내림차순). 실패하면 null */
export async function fetchStockGroups(kind: GroupKind): Promise<StockGroup[] | null> {
  const page = (n: number) =>
    fetchNaverJson<NaverGroupList>(`/stocks/${kind}?page=${n}&pageSize=${MAX_PAGE_SIZE}`, 60);

  const first = await page(1);
  if (!first?.groups) return null;

  // 테마는 100개가 넘어 나머지 쪽을 이어 받는다
  const pages = Math.ceil((first.totalCount ?? first.groups.length) / MAX_PAGE_SIZE);
  const rest = pages > 1 ? await Promise.all(Array.from({ length: pages - 1 }, (_, i) => page(i + 2))) : [];

  return [first, ...rest]
    .flatMap((p) => p?.groups ?? [])
    .map(parseStockGroup)
    .filter((g): g is StockGroup => g !== null)
    .sort((a, b) => b.changeRate - a.changeRate);
}

/** 업종·테마 하나의 소속 종목(등락률 내림차순, 최대 100개). 없거나 실패하면 null */
export async function fetchStockGroupDetail(kind: GroupKind, no: number): Promise<StockGroupDetail | null> {
  const res = await fetchNaverJson<NaverGroupDetail>(
    `/stocks/${kind}/${no}?page=1&pageSize=${MAX_PAGE_SIZE}`,
    LIST_REVALIDATE,
  );
  const group = parseStockGroup(res?.groupInfo);
  if (!res || !group) return null;
  return {
    group,
    stocks: (res.stocks ?? []).map(parseLiveStock).filter((s): s is LiveStock => s !== null),
    description: res.themeDescription ? decodeHtmlEntities(res.themeDescription) : null,
    reasons: res.themeItemInfoMap ?? {},
  };
}

/** 증권 주요 뉴스 최신 `limit`건. 실패하면 null */
export async function fetchMarketNews(limit: number): Promise<MarketNewsItem[] | null> {
  const res = await fetchNaverJson<NaverNews[]>(
    `/news/list?category=mainnews&pageSize=${Math.min(limit, MAX_PAGE_SIZE)}&page=1`,
    120,
  );
  if (!Array.isArray(res)) return null;
  return res.map(parseMarketNews).filter((n): n is MarketNewsItem => n !== null);
}
