/**
 * 시장지표(환율·금리·원자재·해외 지수·변동성) 정의와 Naver 응답 정규화.
 *
 * 지표 묶음 표(`INDICATOR_GROUPS`), 순수 함수(`toIndicatorQuote`, `buildGroups`, `formatTradedAt`,
 * `pickSummary`)와 서버에서 쓰는 조회 함수(`fetchMarketIndicators`)가 함께 있습니다.
 * 조회는 Naver를 직접 부르니 서버(페이지·Route Handler)에서만 씁니다. 한 줄 시세 타입과
 * 읽는 함수는 `lib/market-index.ts`의 `IndexQuote`·`parseIndexQuote`를 그대로 씁니다.
 */

import { parseIndexQuote, type IndexQuote } from '@/lib/market-index';
import { fetchNaverJson, NAVER_HOSTS } from '@/lib/naver';

/** 화면에 놓는 묶음 키 */
export type IndicatorGroupKey = 'fx' | 'bond' | 'energy' | 'metals' | 'us' | 'world';

/**
 * Naver 조회 종류. `index`는 `api.stock.naver.com/index/{code}/basic`(해외 지수),
 * 나머지는 `front-api/marketIndex/productDetail`의 `category`.
 */
export type IndicatorCategory = 'exchange' | 'bond' | 'energy' | 'metals' | 'index';

/** 지표 하나의 정의 */
export interface IndicatorSpec {
  /** Naver reutersCode (`US10YT=RR`처럼 `=`가 들어 있을 수 있다) */
  code: string;
  category: IndicatorCategory;
  /** 화면에 쓰는 짧은 이름. Naver 이름보다 우선 */
  label: string;
  /** 이름 옆에 작게 보이는 단위. 없으면 빈 문자열 */
  unit: string;
  /** 값·전일 대비의 소수 자릿수 */
  digits: number;
}

/** 지표 한 줄 시세: 지수·환율 시세에 단위·자릿수·묶음을 더한 것 */
export interface IndicatorQuote extends IndexQuote {
  unit: string;
  digits: number;
  group: IndicatorGroupKey;
}

export interface IndicatorGroup {
  key: IndicatorGroupKey;
  title: string;
  items: IndicatorQuote[];
}

export interface MarketIndicators {
  groups: IndicatorGroup[];
  /** 서버가 모은 시각(ISO) */
  fetchedAt: string;
}

const fx = (code: string, label: string, digits = 2): IndicatorSpec => ({
  code,
  category: 'exchange',
  label,
  unit: '원',
  digits,
});
const bond = (code: string, label: string): IndicatorSpec => ({
  code,
  category: 'bond',
  label,
  unit: '%',
  digits: 3,
});
const world = (code: string, label: string): IndicatorSpec => ({
  code,
  category: 'index',
  label,
  unit: '',
  digits: 2,
});

/**
 * 묶음 정의. 화면은 이 순서대로 놓는다. 각 코드는 2026-12-04에 Naver에서 값이 오는 것을 확인했다.
 * 일본 엔은 100엔 기준 값이다.
 */
export const INDICATOR_GROUPS: { key: IndicatorGroupKey; title: string; specs: IndicatorSpec[] }[] = [
  {
    key: 'fx',
    title: '환율',
    specs: [
      fx('FX_USDKRW', '미국 달러'),
      fx('FX_EURKRW', '유럽 유로'),
      fx('FX_JPYKRW', '일본 엔(100엔)'),
      fx('FX_CNYKRW', '중국 위안'),
      fx('FX_GBPKRW', '영국 파운드'),
      { code: '.DXY', category: 'exchange', label: '달러인덱스', unit: '', digits: 2 },
    ],
  },
  {
    key: 'bond',
    title: '금리',
    specs: [
      bond('KR3YT=RR', '한국 국채 3년'),
      bond('KR10YT=RR', '한국 국채 10년'),
      bond('US2YT=RR', '미국 국채 2년'),
      bond('US10YT=RR', '미국 국채 10년'),
      bond('JP10YT=RR', '일본 국채 10년'),
      bond('DE10YT=RR', '독일 국채 10년'),
    ],
  },
  {
    key: 'energy',
    title: '에너지',
    specs: [
      { code: 'CLcv1', category: 'energy', label: 'WTI', unit: '달러/배럴', digits: 2 },
      { code: 'LCOcv1', category: 'energy', label: '브렌트유', unit: '달러/배럴', digits: 2 },
      { code: 'NGcv1', category: 'energy', label: '천연가스', unit: '달러/MMBtu', digits: 3 },
    ],
  },
  {
    key: 'metals',
    title: '금속',
    specs: [
      { code: 'GCcv1', category: 'metals', label: '국제 금', unit: '달러/온스', digits: 2 },
      { code: 'SIcv1', category: 'metals', label: '은', unit: '달러/온스', digits: 2 },
      { code: 'PLcv1', category: 'metals', label: '백금', unit: '달러/온스', digits: 2 },
      { code: 'HGcv1', category: 'metals', label: '구리', unit: '달러/파운드', digits: 3 },
    ],
  },
  {
    key: 'us',
    title: '미국 지수·변동성',
    specs: [
      world('.DJI', '다우'),
      world('.IXIC', '나스닥'),
      world('.NDX', '나스닥 100'),
      world('.INX', 'S&P 500'),
      world('.SOX', '필라델피아 반도체'),
      world('.VIX', 'VIX'),
    ],
  },
  {
    key: 'world',
    title: '아시아·유럽 지수',
    specs: [
      world('.N225', '닛케이 225'),
      world('.SSEC', '상해종합'),
      world('.HSI', '항셍'),
      world('.TWII', '대만 가권'),
      world('.GDAXI', '독일 DAX'),
      world('.FTSE', '영국 FTSE 100'),
    ],
  },
];

/** 요약 타일에 올리는 대표 지표. 이 순서로 놓는다 */
export const SUMMARY_CODES = [
  'FX_USDKRW',
  'FX_JPYKRW',
  '.DXY',
  'KR10YT=RR',
  'US10YT=RR',
  'CLcv1',
  'GCcv1',
  '.VIX',
] as const;

/** 시세 캐시(초) */
const REVALIDATE = 60;

// ── 순수 함수 ─────────────────────────────────────────────────────

/** 지표 하나를 읽을 Naver 경로와 호스트. 코드의 `=`·`.`는 주소에 맞게 인코딩한다 */
export function indicatorRequest(spec: IndicatorSpec): { path: string; base: string; wrapped: boolean } {
  const code = encodeURIComponent(spec.code);
  if (spec.category === 'index') {
    return { path: `/index/${code}/basic`, base: NAVER_HOSTS.API, wrapped: false };
  }
  return {
    path: `/marketIndex/productDetail?category=${spec.category}&reutersCode=${code}`,
    base: NAVER_HOSTS.FRONT,
    wrapped: true,
  };
}

type NaverBasic = Parameters<typeof parseIndexQuote>[0];

/**
 * Naver 응답 하나를 `IndicatorQuote`로. 값이 없으면 null.
 * 이름은 정의의 짧은 이름을 쓴다(`parseIndexQuote`가 고른 이름보다 우선).
 */
export function toIndicatorQuote(
  raw: NaverBasic,
  spec: IndicatorSpec,
  group: IndicatorGroupKey,
): IndicatorQuote | null {
  const quote = parseIndexQuote(raw, spec.code);
  if (!quote) return null;
  return { ...quote, name: spec.label, unit: spec.unit, digits: spec.digits, group };
}

/**
 * 묶음별로 모은다. 정의 순서를 지키고, 받지 못한 지표는 빼고, 지표가 하나도 없는 묶음은 뺀다.
 * `quotes`는 `INDICATOR_GROUPS`를 펼친 순서와 같은 길이의 배열(실패는 null).
 */
export function buildGroups(quotes: (IndicatorQuote | null)[]): IndicatorGroup[] {
  let i = 0;
  const groups: IndicatorGroup[] = [];
  for (const g of INDICATOR_GROUPS) {
    const items = g.specs.map(() => quotes[i++]).filter((q): q is IndicatorQuote => q != null);
    if (items.length > 0) groups.push({ key: g.key, title: g.title, items });
  }
  return groups;
}

/** 요약 타일에 올릴 지표를 `SUMMARY_CODES` 순서로 고른다. 없는 것은 건너뛴다 */
export function pickSummary(data: MarketIndicators | null | undefined): IndicatorQuote[] {
  if (!data) return [];
  const byCode = new Map(data.groups.flatMap((g) => g.items).map((q) => [q.code, q]));
  return SUMMARY_CODES.map((code) => byCode.get(code)).filter((q): q is IndicatorQuote => q != null);
}

/**
 * 기준 시각을 "12.04 13:52"로. ISO 문자열의 현지 날짜·시각 부분을 그대로 자른다
 * (브라우저 시간대로 바꾸지 않는다). 못 읽으면 빈 문자열.
 */
export function formatTradedAt(tradedAt: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(tradedAt)) return '';
  return `${tradedAt.slice(5, 10).replace('-', '.')} ${tradedAt.slice(11, 16)}`;
}

// ── 조회(서버) ────────────────────────────────────────────────────

async function fetchIndicator(spec: IndicatorSpec, group: IndicatorGroupKey): Promise<IndicatorQuote | null> {
  const { path, base, wrapped } = indicatorRequest(spec);
  if (wrapped) {
    const res = await fetchNaverJson<{ result?: NaverBasic }>(path, REVALIDATE, base);
    return toIndicatorQuote(res?.result, spec, group);
  }
  return toIndicatorQuote(await fetchNaverJson<NaverBasic>(path, REVALIDATE, base), spec, group);
}

/**
 * 시장지표 전체. 지표마다 따로 받아 실패한 것은 빼고 받은 것만 묶어 돌려준다
 * (하나도 못 받으면 `groups`가 빈 배열).
 */
export async function fetchMarketIndicators(): Promise<MarketIndicators> {
  const quotes = await Promise.all(
    INDICATOR_GROUPS.flatMap((g) => g.specs.map((spec) => fetchIndicator(spec, g.key))),
  );
  return { groups: buildGroups(quotes), fetchedAt: new Date().toISOString() };
}
