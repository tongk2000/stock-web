/**
 * 종목 요약(투자 정보)·호가·동일업종 비교: 타입과 네이버 응답 정규화.
 *
 * 순수 함수(`parse*`, `rangePosition`, `upsidePercent`, `recommLabel`, `formatKrwUnits`)와
 * 서버에서 쓰는 조회 함수(`fetchStockSummary`, `fetchOrderBook`)가 함께 있습니다.
 * 조회는 네이버를 직접 부르니 서버(Route Handler)에서만 씁니다. 타입과 순수 함수는
 * 클라이언트 컴포넌트도 import합니다.
 */

import { fetchNaverJson } from '@/lib/naver';
import { parseDecimalOrNull, parseInt0 } from '@/lib/parsers';

/** 같은 업종 종목 한 줄 */
export interface PeerStock {
  code: string;
  name: string;
  /** 시장 이름(코스피·코스닥). 모르면 빈 문자열 */
  market: string;
  price: number | null;
  change: number | null;
  /** 등락률(%) */
  changeRate: number | null;
  /** 시가총액(원) */
  marketCap: number | null;
}

/** 증권사 컨센서스(최근 3개월 전망 평균) */
export interface Consensus {
  /** 목표주가 평균(원) */
  targetPrice: number | null;
  /** 투자의견 평균. 1 적극매도 ~ 5 적극매수 */
  recommMean: number | null;
  /** 기준일 `YYYY-MM-DD` */
  date: string;
}

/** 종목 요약. 값이 없으면 null(ETF·적자 기업은 지표 일부가 없다) */
export interface StockSummary {
  code: string;
  name: string;
  /** 네이버 `stockEndType`(`stock`·`etf`·`etn` 등) */
  endType: string;
  /** 현재가(네이버 basic, 차트 머리와 같은 출처) */
  price: number | null;
  change: number | null;
  changeRate: number | null;
  /** 네이버 marketStatus(`OPEN`·`CLOSE` 등). 모르면 빈 문자열 */
  marketStatus: string;
  /** 체결 시각 ISO(현지 오프셋 포함). 모르면 빈 문자열 */
  tradedAt: string;
  prevClose: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  /** 거래량(주) */
  volume: number | null;
  /** 거래대금(원) */
  tradingValue: number | null;
  /** 시가총액(원) */
  marketCap: number | null;
  /** 외국인 소진율(%) */
  foreignRate: number | null;
  high52w: number | null;
  low52w: number | null;
  per: number | null;
  eps: number | null;
  /** 추정 PER(컨센서스) */
  cnsPer: number | null;
  cnsEps: number | null;
  pbr: number | null;
  bps: number | null;
  /** 배당수익률(%) */
  dividendYield: number | null;
  /** 주당배당금(원) */
  dividend: number | null;
  consensus: Consensus | null;
  industryCode: string | null;
  /** 같은 업종 종목(자기 자신은 빠져 있다) */
  peers: PeerStock[];
  /** 서버가 모은 시각(ISO) */
  fetchedAt: string;
}

/** 호가 한 단계 */
export interface OrderBookLevel {
  price: number;
  /** 잔량(주) */
  quantity: number;
}

/** 매도·매수 5단계 호가. 둘 다 가격이 비싼 것부터(화면 위에서 아래로) */
export interface OrderBook {
  /** 전일 종가. 호가 색·등락률의 기준 */
  prevClose: number | null;
  asks: OrderBookLevel[];
  bids: OrderBookLevel[];
  totalAsk: number;
  totalBid: number;
  fetchedAt: string;
}

// ── 네이버 응답 모양 ───────────────────────────────────────────────

type NaverPeer = {
  itemCode?: string;
  stockName?: string;
  closePrice?: string;
  compareToPreviousClosePrice?: string;
  fluctuationsRatio?: string;
  /** 백만원 단위 */
  marketValue?: string;
  stockExchangeType?: { nameKor?: string };
};

export type NaverStockIntegration = {
  itemCode?: string;
  stockName?: string;
  stockEndType?: string;
  totalInfos?: { code: string; key?: string; value: string }[];
  consensusInfo?: {
    createDate?: string;
    recommMean?: string;
    priceTargetMean?: string;
  } | null;
  industryCode?: string | null;
  industryCompareInfo?: NaverPeer[] | null;
};

export type NaverStockBasic = {
  closePrice?: string;
  compareToPreviousClosePrice?: string;
  fluctuationsRatio?: string;
  marketStatus?: string;
  localTradedAt?: string;
};

type NaverAskLevel = { price?: string; count?: string; rate?: number };

export type NaverAskingPrice = {
  lastClosePrice?: number | string;
  totalSell?: string;
  totalBuy?: string;
  /** 매도호가. 키 이름이 단수다 */
  sellInfo?: NaverAskLevel[] | null;
  /** 매수호가. 키 이름이 복수다 */
  buyInfos?: NaverAskLevel[] | null;
};

// ── 순수 함수 ─────────────────────────────────────────────────────

/** `"6.13배"`, `"-1,972원"`, `"46.06%"` 같은 값을 숫자로. `"N/A"`·`"-"`·빈 값은 null */
function num(value: string | undefined | null): number | null {
  return parseDecimalOrNull(value ?? undefined);
}

/** 0 이하를 값 없음으로 보는 가격용(목표주가, 52주 고저 등) */
function positiveOrNull(value: string | undefined | null): number | null {
  const n = num(value);
  return n != null && n > 0 ? n : null;
}

/**
 * `"1,138조 2,704억"`, `"277억"`, `"3,456만"` 같은 금액을 원 단위로. 단위가 없으면 그대로 읽는다.
 * `parsers.ts`의 `parseKrwAmount`는 `만`을 모르므로 여기서 따로 읽는다.
 */
export function parseKrwText(value: string | undefined | null): number | null {
  if (!value) return null;
  const compact = value.replace(/,/g, '').replace(/\s+/g, '');
  const units: [RegExp, number][] = [
    [/(-?\d+(?:\.\d+)?)조/, 1e12],
    [/(-?\d+(?:\.\d+)?)억/, 1e8],
    [/(-?\d+(?:\.\d+)?)만/, 1e4],
  ];
  let total = 0;
  let matched = false;
  for (const [re, mul] of units) {
    const m = compact.match(re);
    if (m) {
      matched = true;
      total += Number.parseFloat(m[1]) * mul;
    }
  }
  return matched ? Math.round(total) : num(value);
}

/** 같은 업종 응답 한 줄을 `PeerStock`으로. 코드·이름이 없으면 null */
export function parsePeer(raw: NaverPeer | null | undefined): PeerStock | null {
  if (!raw?.itemCode || !raw.stockName) return null;
  const capMillions = num(raw.marketValue);
  return {
    code: raw.itemCode,
    name: raw.stockName,
    market: raw.stockExchangeType?.nameKor ?? '',
    price: positiveOrNull(raw.closePrice),
    change: num(raw.compareToPreviousClosePrice),
    changeRate: num(raw.fluctuationsRatio),
    marketCap: capMillions == null ? null : capMillions * 1_000_000,
  };
}

/**
 * integration(지표·컨센서스·동일업종)과 basic(현재가)을 합쳐 `StockSummary`로.
 * integration이 없거나 `totalInfos`가 배열이 아니면 null. basic이 없으면 현재가만 비운다.
 */
export function parseStockSummary(
  code: string,
  integration: NaverStockIntegration | null | undefined,
  basic: NaverStockBasic | null | undefined,
  fetchedAt: string = new Date().toISOString(),
): StockSummary | null {
  if (!integration || !Array.isArray(integration.totalInfos)) return null;
  const info = new Map(integration.totalInfos.map((t) => [t.code, t.value]));

  const c = integration.consensusInfo;
  const consensus: Consensus | null = c
    ? {
        targetPrice: positiveOrNull(c.priceTargetMean),
        recommMean: positiveOrNull(c.recommMean),
        date: c.createDate ?? '',
      }
    : null;

  const peers = (integration.industryCompareInfo ?? [])
    .map(parsePeer)
    .filter((p): p is PeerStock => p !== null && p.code !== code);

  return {
    code,
    name: integration.stockName ?? '',
    endType: integration.stockEndType ?? '',
    price: positiveOrNull(basic?.closePrice),
    change: basic ? num(basic.compareToPreviousClosePrice) : null,
    changeRate: basic ? num(basic.fluctuationsRatio) : null,
    marketStatus: basic?.marketStatus ?? '',
    tradedAt: basic?.localTradedAt ?? '',
    prevClose: positiveOrNull(info.get('lastClosePrice')),
    open: positiveOrNull(info.get('openPrice')),
    high: positiveOrNull(info.get('highPrice')),
    low: positiveOrNull(info.get('lowPrice')),
    volume: num(info.get('accumulatedTradingVolume')),
    tradingValue: parseKrwText(info.get('accumulatedTradingValue')),
    marketCap: parseKrwText(info.get('marketValue')),
    foreignRate: num(info.get('foreignRate')),
    high52w: positiveOrNull(info.get('highPriceOf52Weeks')),
    low52w: positiveOrNull(info.get('lowPriceOf52Weeks')),
    per: num(info.get('per')),
    eps: num(info.get('eps')),
    cnsPer: num(info.get('cnsPer')),
    cnsEps: num(info.get('cnsEps')),
    pbr: num(info.get('pbr')),
    bps: num(info.get('bps')),
    dividendYield: num(info.get('dividendYieldRatio')),
    dividend: num(info.get('dividend')),
    consensus:
      consensus && (consensus.targetPrice != null || consensus.recommMean != null) ? consensus : null,
    industryCode: integration.industryCode ? String(integration.industryCode) : null,
    peers,
    fetchedAt,
  };
}

/** 호가 단계 배열을 숫자로 읽고 가격이 없는(0) 단계를 버린 뒤 비싼 가격부터 늘어놓는다 */
function parseLevels(levels: NaverAskLevel[] | null | undefined): OrderBookLevel[] {
  return (levels ?? [])
    .map((l) => ({ price: parseInt0(l.price), quantity: parseInt0(l.count) }))
    .filter((l) => l.price > 0)
    .sort((a, b) => b.price - a.price);
}

/** 호가 응답을 `OrderBook`으로. 응답이 없으면 null */
export function parseOrderBook(
  raw: NaverAskingPrice | null | undefined,
  fetchedAt: string = new Date().toISOString(),
): OrderBook | null {
  if (!raw || typeof raw !== 'object') return null;
  const asks = parseLevels(raw.sellInfo);
  const bids = parseLevels(raw.buyInfos);
  const prev =
    typeof raw.lastClosePrice === 'number' ? raw.lastClosePrice : parseInt0(raw.lastClosePrice);
  return {
    prevClose: prev > 0 ? prev : null,
    asks,
    bids,
    // 합계가 비면 단계 합으로 채운다
    totalAsk: parseInt0(raw.totalSell) || asks.reduce((s, l) => s + l.quantity, 0),
    totalBid: parseInt0(raw.totalBuy) || bids.reduce((s, l) => s + l.quantity, 0),
    fetchedAt,
  };
}

/**
 * `value`가 `low`~`high` 사이 어디쯤인지 0~1로(범위 밖은 끝에 붙인다).
 * 값이 하나라도 없거나 범위가 0이면 null.
 */
export function rangePosition(
  value: number | null | undefined,
  low: number | null | undefined,
  high: number | null | undefined,
): number | null {
  if (value == null || low == null || high == null) return null;
  if (!Number.isFinite(value) || !Number.isFinite(low) || !Number.isFinite(high) || high <= low) {
    return null;
  }
  return Math.min(1, Math.max(0, (value - low) / (high - low)));
}

/** 목표가가 현재가보다 몇 % 위(아래면 음수)인지. 값이 없거나 현재가가 0 이하면 null */
export function upsidePercent(
  target: number | null | undefined,
  price: number | null | undefined,
): number | null {
  if (target == null || price == null || !(price > 0) || !Number.isFinite(target)) return null;
  return ((target - price) / price) * 100;
}

/** 투자의견 다섯 칸의 이름. 1 적극매도 ~ 5 적극매수 */
export const RECOMM_LABELS = ['적극매도', '매도', '중립', '매수', '적극매수'] as const;

/** 투자의견 평균(1~5)을 가장 가까운 칸 이름으로. 값이 없으면 null */
export function recommLabel(mean: number | null | undefined): string | null {
  if (mean == null || !Number.isFinite(mean)) return null;
  const idx = Math.min(5, Math.max(1, Math.round(mean))) - 1;
  return RECOMM_LABELS[idx];
}

/**
 * 원 단위 금액을 `"1,138조 2,704억"`·`"6조 372억"`·`"277억"`처럼(네이버 표기).
 * 1억 미만은 `"3,456만"`, 1만 미만은 그대로. 값이 없으면 `-`.
 */
export function formatKrwUnits(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '-';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  if (abs >= 1e8) {
    const jo = Math.floor(abs / 1e12);
    const eok = Math.floor((abs - jo * 1e12) / 1e8);
    const parts: string[] = [];
    if (jo > 0) parts.push(`${jo.toLocaleString('ko-KR')}조`);
    if (eok > 0 || jo === 0) parts.push(`${eok.toLocaleString('ko-KR')}억`);
    return sign + parts.join(' ');
  }
  if (abs >= 1e4) return `${sign}${Math.floor(abs / 1e4).toLocaleString('ko-KR')}만`;
  return `${sign}${Math.round(abs).toLocaleString('ko-KR')}`;
}

// ── 조회(서버) ────────────────────────────────────────────────────

/** 요약 캐시(초). 장중 폴링 주기(30초)와 맞춘다 */
export const SUMMARY_REVALIDATE = 30;
/** 호가 캐시(초) */
export const ORDERBOOK_REVALIDATE = 15;

/** 종목 요약(지표·컨센서스·동일업종 + 현재가). integration을 못 받으면 null */
export async function fetchStockSummary(code: string): Promise<StockSummary | null> {
  const [integration, basic] = await Promise.all([
    fetchNaverJson<NaverStockIntegration>(`/stock/${code}/integration`, SUMMARY_REVALIDATE),
    fetchNaverJson<NaverStockBasic>(`/stock/${code}/basic`, SUMMARY_REVALIDATE),
  ]);
  return parseStockSummary(code, integration, basic);
}

/** 매도·매수 5단계 호가. 못 받으면 null */
export async function fetchOrderBook(code: string): Promise<OrderBook | null> {
  const raw = await fetchNaverJson<NaverAskingPrice>(`/stock/${code}/askingPrice`, ORDERBOOK_REVALIDATE);
  return parseOrderBook(raw);
}
