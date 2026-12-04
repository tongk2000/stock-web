/**
 * 시장 지수(코스피·코스닥·코스피200, 해외 지수, 환율) 타입과 Naver 응답 정규화.
 *
 * 순수 함수(`parse*`, `downsample`, `directionOf`)와 서버에서 쓰는 조회 함수
 * (`fetchMarketOverview`, `fetchIndexCandles`)가 함께 있습니다. 조회는 Naver를
 * 직접 부르니 서버(페이지·Route Handler)에서만 씁니다.
 */

import type { Candle } from '@/types/stock';
import { fetchNaverJson, NAVER_HOSTS } from '@/lib/naver';
import { parseFloat0, parseInt0 } from '@/lib/parsers';
import { kstNow } from '@/lib/time';

/** 국내 지수 코드(Naver itemCode). 화면에 놓는 순서 */
export const DOMESTIC_INDEX_CODES = ['KOSPI', 'KOSDAQ', 'KPI200'] as const;
export type DomesticIndexCode = (typeof DOMESTIC_INDEX_CODES)[number];

/** 해외 지수 코드(Naver reutersCode) */
export const WORLD_INDEX_CODES = ['.DJI', '.IXIC', '.INX'] as const;

/** 화면에 쓰는 짧은 이름. Naver 이름(예: "나스닥 종합")보다 우선 */
export const INDEX_LABELS: Record<string, string> = {
  KOSPI: '코스피',
  KOSDAQ: '코스닥',
  KPI200: '코스피200',
  '.DJI': '다우',
  '.IXIC': '나스닥',
  '.INX': 'S&P 500',
  FX_USDKRW: '달러/원',
};

export function isDomesticIndexCode(code: string): code is DomesticIndexCode {
  return (DOMESTIC_INDEX_CODES as readonly string[]).includes(code);
}

export type Direction = 'up' | 'down' | 'flat';

/** 지수·환율 한 줄 시세 */
export interface IndexQuote {
  code: string;
  name: string;
  value: number;
  change: number;
  /** 등락률(%) */
  changeRate: number;
  /** Naver marketStatus(`OPEN`·`CLOSE` 등). 해외 지수는 없어 빈 문자열 */
  marketStatus: string;
  /** ISO 시각(현지 기준 오프셋 포함) */
  tradedAt: string;
}

/** 투자자별 순매수(억원) */
export interface InvestorFlow {
  individual: number;
  foreign: number;
  institution: number;
}

/** 등락 종목 수. `up`·`down`에 상한가·하한가가 들어 있다 */
export interface Breadth {
  up: number;
  down: number;
  flat: number;
  upperLimit: number;
  lowerLimit: number;
}

/** 장중 추이 한 점. `t`는 KST `HHmm` */
export interface IntradayPoint {
  t: string;
  v: number;
}

/** 국내 지수 상세 */
export interface DomesticIndex extends IndexQuote {
  code: DomesticIndexCode;
  prevClose: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  /** 거래량(천주) */
  volume: number | null;
  /** 거래대금(원) */
  tradingValue: number | null;
  high52w: number | null;
  low52w: number | null;
  investors: InvestorFlow | null;
  breadth: Breadth | null;
  /** 오늘(장 전이면 직전 거래일) 추이. 줄여서 담는다 */
  intraday: IntradayPoint[];
}

export interface MarketOverview {
  domestic: DomesticIndex[];
  world: IndexQuote[];
  fx: IndexQuote | null;
  /** 서버가 모은 시각(ISO) */
  fetchedAt: string;
}

// ── Naver 응답 모양 ───────────────────────────────────────────────

type NaverIndexBasic = {
  itemCode?: string;
  reutersCode?: string;
  stockName?: string;
  indexName?: string;
  name?: string;
  closePrice?: string;
  compareToPreviousClosePrice?: string;
  fluctuations?: string;
  fluctuationsRatio?: string;
  marketStatus?: string;
  localTradedAt?: string;
};

type NaverIndexIntegration = {
  totalInfos?: { code: string; value: string }[];
  dealTrendInfo?: {
    personalValue?: string;
    foreignValue?: string;
    institutionalValue?: string;
  };
  upDownStockInfo?: {
    upperCount?: string;
    riseCount?: string;
    lowerCount?: string;
    fallCount?: string;
    steadyCount?: string;
  };
};

type NaverIndexMinute = { localDateTime: string; currentPrice: number };
type NaverIndexDayChart = {
  lastClosePrice?: number;
  priceInfos?: NaverIndexMinute[];
};
type NaverIndexDaily = {
  localDate: string;
  closePrice: number;
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  accumulatedTradingVolume: number;
};

// ── 순수 함수 ─────────────────────────────────────────────────────

/** 부호로 방향을 정한다. 0·NaN은 보합 */
export function directionOf(value: number): Direction {
  return value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
}

/**
 * 지수·환율 기본 응답을 `IndexQuote`로. 값(`closePrice`)이 없으면 null.
 * 환율 응답은 등락 폭이 `fluctuations`에 온다.
 */
export function parseIndexQuote(raw: NaverIndexBasic | null | undefined, code: string): IndexQuote | null {
  if (!raw || typeof raw.closePrice !== 'string' || raw.closePrice === '') return null;
  return {
    code,
    name: INDEX_LABELS[code] ?? raw.stockName ?? raw.indexName ?? raw.name ?? code,
    value: parseFloat0(raw.closePrice),
    change: parseFloat0(raw.compareToPreviousClosePrice ?? raw.fluctuations),
    changeRate: parseFloat0(raw.fluctuationsRatio),
    marketStatus: raw.marketStatus ?? '',
    tradedAt: raw.localTradedAt ?? '',
  };
}

/** `"177,011천주"`, `"5,518.27"` 같은 값을 숫자로. 없거나 못 읽으면 null */
function numOrNull(value: string | undefined): number | null {
  if (!value) return null;
  const n = Number.parseFloat(value.replace(/,/g, '').replace(/[^\d.+-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** integration 응답에서 전일·시고저·거래량·대금·52주, 수급, 등락 종목 수를 뽑는다 */
export function parseIndexIntegration(raw: NaverIndexIntegration | null | undefined): Pick<
  DomesticIndex,
  'prevClose' | 'open' | 'high' | 'low' | 'volume' | 'tradingValue' | 'high52w' | 'low52w' | 'investors' | 'breadth'
> {
  const info = new Map((raw?.totalInfos ?? []).map((t) => [t.code, t.value]));
  // 대금은 "17,432,147백만"으로 온다
  const valueMillions = numOrNull(info.get('accumulatedTradingValue'));
  const deal = raw?.dealTrendInfo;
  const ud = raw?.upDownStockInfo;

  return {
    prevClose: numOrNull(info.get('lastClosePrice')),
    open: numOrNull(info.get('openPrice')),
    high: numOrNull(info.get('highPrice')),
    low: numOrNull(info.get('lowPrice')),
    volume: numOrNull(info.get('accumulatedTradingVolume')),
    tradingValue: valueMillions == null ? null : valueMillions * 1_000_000,
    high52w: numOrNull(info.get('highPriceOf52Weeks')),
    low52w: numOrNull(info.get('lowPriceOf52Weeks')),
    investors: deal
      ? {
          individual: parseInt0(deal.personalValue),
          foreign: parseInt0(deal.foreignValue),
          institution: parseInt0(deal.institutionalValue),
        }
      : null,
    breadth: ud
      ? {
          up: parseInt0(ud.riseCount),
          down: parseInt0(ud.fallCount),
          flat: parseInt0(ud.steadyCount),
          upperLimit: parseInt0(ud.upperCount),
          lowerLimit: parseInt0(ud.lowerCount),
        }
      : null,
  };
}

/**
 * 점 배열을 `max`개 안팎으로 줄인다. 일정 간격으로 고르고 마지막 점은 꼭 남긴다
 * (현재가가 그래프 끝에 오도록).
 */
export function downsample<T>(points: T[], max: number): T[] {
  if (max <= 0) return [];
  if (points.length <= max) return points;
  const step = Math.ceil(points.length / max);
  const out = points.filter((_, i) => i % step === 0);
  const last = points[points.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  return out;
}

/** 분봉 응답(`localDateTime: "20261204090000"`)을 `HHmm`·값 점으로 */
export function parseIntraday(infos: NaverIndexMinute[] | null | undefined): IntradayPoint[] {
  return (infos ?? [])
    .filter((p) => typeof p.localDateTime === 'string' && Number.isFinite(p.currentPrice))
    .map((p) => ({ t: p.localDateTime.slice(8, 12), v: p.currentPrice }));
}

/** 일봉 응답(`localDate: "20261204"`)을 차트용 `Candle`로. 날짜 오름차순으로 온다 */
export function parseIndexCandles(rows: NaverIndexDaily[] | null | undefined): Candle[] {
  return (rows ?? [])
    .filter((r) => /^\d{8}$/.test(r.localDate) && Number.isFinite(r.closePrice))
    .map((r) => ({
      date: `${r.localDate.slice(0, 4)}-${r.localDate.slice(4, 6)}-${r.localDate.slice(6, 8)}`,
      open: r.openPrice,
      high: r.highPrice,
      low: r.lowPrice,
      close: r.closePrice,
      volume: r.accumulatedTradingVolume,
    }));
}

// ── 조회(서버) ────────────────────────────────────────────────────

/** 시세 캐시(초). 장중 폴링 주기와 맞춘다 */
const QUOTE_REVALIDATE = 30;
/** 장중 추이 그래프에 담는 점 수 상한(1분봉 약 390개를 5분 간격쯤으로) */
const INTRADAY_MAX_POINTS = 80;

async function fetchDomesticIndex(code: DomesticIndexCode): Promise<DomesticIndex | null> {
  const [basic, integration, chart] = await Promise.all([
    fetchNaverJson<NaverIndexBasic>(`/index/${code}/basic`, QUOTE_REVALIDATE),
    fetchNaverJson<NaverIndexIntegration>(`/index/${code}/integration`, QUOTE_REVALIDATE),
    fetchNaverJson<NaverIndexDayChart>(
      `/chart/domestic/index/${code}?periodType=day`,
      QUOTE_REVALIDATE,
      NAVER_HOSTS.API,
    ),
  ]);
  const quote = parseIndexQuote(basic, code);
  if (!quote) return null;
  const detail = parseIndexIntegration(integration);
  return {
    ...quote,
    code,
    ...detail,
    prevClose: detail.prevClose ?? chart?.lastClosePrice ?? null,
    intraday: downsample(parseIntraday(chart?.priceInfos), INTRADAY_MAX_POINTS),
  };
}

/**
 * 홈·지수 페이지·헤더 띠가 쓰는 시장 요약. 일부가 실패해도 받은 것만 담아 돌려준다
 * (국내 지수가 하나도 없으면 `domestic`이 빈 배열).
 */
export async function fetchMarketOverview(): Promise<MarketOverview> {
  const [domestic, world, fxRes] = await Promise.all([
    Promise.all(DOMESTIC_INDEX_CODES.map(fetchDomesticIndex)),
    Promise.all(
      WORLD_INDEX_CODES.map(async (code) =>
        parseIndexQuote(
          await fetchNaverJson<NaverIndexBasic>(`/index/${code}/basic`, 60, NAVER_HOSTS.API),
          code,
        ),
      ),
    ),
    fetchNaverJson<{ result?: NaverIndexBasic }>(
      '/marketIndex/productDetail?category=exchange&reutersCode=FX_USDKRW',
      60,
      NAVER_HOSTS.FRONT,
    ),
  ]);

  return {
    domestic: domestic.filter((d): d is DomesticIndex => d !== null),
    world: world.filter((w): w is IndexQuote => w !== null),
    fx: parseIndexQuote(fxRes?.result, 'FX_USDKRW'),
    fetchedAt: new Date().toISOString(),
  };
}

/** 지수 일봉(최근 `years`년). 실패하면 null */
export async function fetchIndexCandles(code: DomesticIndexCode, years = 3): Promise<Candle[] | null> {
  // KST 날짜로 구간을 만든다(시각은 00:00 고정이라 하루 단위로만 캐시 키가 바뀐다)
  const now = kstNow();
  const ymd = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, '');
  const end = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const start = new Date(now);
  start.setUTCFullYear(start.getUTCFullYear() - years);

  const rows = await fetchNaverJson<NaverIndexDaily[]>(
    `/chart/domestic/index/${code}/day?startDateTime=${ymd(start)}0000&endDateTime=${ymd(end)}0000`,
    60,
    NAVER_HOSTS.API,
  );
  return Array.isArray(rows) ? parseIndexCandles(rows) : null;
}
