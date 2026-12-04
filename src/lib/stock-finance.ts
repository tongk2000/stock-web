/**
 * 종목 재무(연간·분기 실적)와 증권사 리서치 타입, Naver 응답 정규화.
 *
 * 순수 함수(`parseFinance`, `parseResearch`, `researchUrl`)와 서버에서 쓰는 조회 함수
 * (`fetchFinance`, `fetchResearch`)가 함께 있습니다. 조회는 Naver를 직접 부르니
 * 서버(Route Handler)에서만 씁니다.
 */

import { fetchNaverJson } from '@/lib/naver';
import { decodeHtmlEntities, parseDecimalOrNull } from '@/lib/parsers';

export type FinancePeriod = 'annual' | 'quarter';

/** 재무 표의 단위. 금액은 억원, 비율은 %, 주당 값은 원, 배수는 배. 모르는 항목은 빈 문자열 */
export type FinanceUnit = '억원' | '%' | '원' | '배' | '';

export interface FinancePeriodInfo {
  /** Naver 열 키 ("202512") */
  key: string;
  /** 화면 표기 ("2025.12") */
  label: string;
  /** 증권사 컨센서스(추정치) 기간인지 */
  isEstimate: boolean;
}

export interface FinanceRow {
  title: string;
  unit: FinanceUnit;
  /** `periods`와 같은 순서. 값이 없으면 null */
  values: (number | null)[];
}

export interface FinanceData {
  periods: FinancePeriodInfo[];
  rows: FinanceRow[];
}

export interface ResearchItem {
  id: number;
  title: string;
  broker: string;
  /** "2026-11-04" */
  date: string;
  /** 본문 앞부분 요약. 없으면 빈 문자열 */
  preview: string;
  readCount: number;
}

/** 재무 표 항목 이름 → 단위 */
const ROW_UNITS: Record<string, FinanceUnit> = {
  매출액: '억원',
  영업이익: '억원',
  당기순이익: '억원',
  지배주주순이익: '억원',
  비지배주주순이익: '억원',
  영업이익률: '%',
  순이익률: '%',
  ROE: '%',
  부채비율: '%',
  당좌비율: '%',
  유보율: '%',
  EPS: '원',
  PER: '배',
  BPS: '원',
  PBR: '배',
  주당배당금: '원',
};

// ── Naver 응답 모양 ───────────────────────────────────────────────

export type NaverFinanceResponse = {
  financeInfo?: {
    trTitleList?: { isConsensus?: string; title?: string; key?: string }[];
    rowList?: {
      title?: string;
      columns?: Record<string, { value?: string } | undefined>;
    }[];
  } | null;
};

export type NaverResearchItem = {
  researchId?: number;
  title?: string;
  brokerName?: string;
  writeDate?: string;
  readCount?: string;
  previewContent?: string;
};

// ── 순수 함수 ─────────────────────────────────────────────────────

/** Naver 재무 응답을 기간 배열과 항목 배열로 바꾼다. `financeInfo`가 없으면(ETF 등) 빈 결과 */
export function parseFinance(raw: NaverFinanceResponse | null | undefined): FinanceData {
  const info = raw?.financeInfo;
  if (!info) return { periods: [], rows: [] };

  const periods: FinancePeriodInfo[] = (info.trTitleList ?? [])
    .filter((p): p is { isConsensus?: string; title: string; key: string } => Boolean(p.key && p.title))
    .map((p) => ({
      key: p.key,
      label: p.title.replace(/\.$/, ''),
      isEstimate: p.isConsensus === 'Y',
    }));

  const rows: FinanceRow[] = (info.rowList ?? [])
    .filter((r): r is { title: string; columns?: Record<string, { value?: string } | undefined> } => Boolean(r.title))
    .map((r) => ({
      title: r.title,
      unit: ROW_UNITS[r.title] ?? '',
      values: periods.map((p) => parseDecimalOrNull(r.columns?.[p.key]?.value)),
    }));

  return { periods, rows };
}

/** Naver 리서치 목록을 화면용으로 바꾼다. id·제목이 없는 줄은 버린다 */
export function parseResearch(raw: NaverResearchItem[] | null | undefined): ResearchItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r): r is NaverResearchItem & { researchId: number; title: string } =>
      typeof r.researchId === 'number' && Boolean(r.title),
    )
    .map((r) => ({
      id: r.researchId,
      title: decodeHtmlEntities(r.title).trim(),
      broker: decodeHtmlEntities(r.brokerName ?? '').trim(),
      date: r.writeDate ?? '',
      preview: decodeHtmlEntities(r.previewContent ?? '').trim(),
      readCount: parseDecimalOrNull(r.readCount) ?? 0,
    }));
}

/** 리포트 원문(네이버 증권 리서치 상세) 주소. 없는 id면 네이버가 404를 준다 */
export function researchUrl(id: number): string {
  return `https://m.stock.naver.com/research/company/${id}`;
}

// ── 서버 조회 ─────────────────────────────────────────────────────

/** 종목 재무. Naver 호출이 실패하면 null(호출부가 502), 재무가 없는 종목은 빈 결과 */
export async function fetchFinance(code: string, period: FinancePeriod): Promise<FinanceData | null> {
  const raw = await fetchNaverJson<NaverFinanceResponse>(`/stock/${code}/finance/${period}`, 3600);
  return raw ? parseFinance(raw) : null;
}

/** 종목 리서치 최근 20건. Naver 호출이 실패하면 null */
export async function fetchResearch(code: string): Promise<ResearchItem[] | null> {
  const raw = await fetchNaverJson<NaverResearchItem[]>(`/research/stock/${code}?pageSize=20&page=1`, 600);
  return raw ? parseResearch(raw) : null;
}
