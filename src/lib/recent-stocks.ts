/**
 * 최근 본 종목 목록과 검색 자동완성 순서를 다루는 순수 함수.
 *
 * 저장(localStorage)과 구독은 `hooks/useRecentStocks.ts`, 조회는 `components/stock/StockSearch.tsx`가 맡고
 * 여기는 목록을 어떻게 고치고 줄 세우는지만 정합니다.
 */

export interface StockRef {
  code: string;
  name: string;
}

/**
 * 방금 본 종목을 맨 앞에 넣는다. 이미 있으면 앞으로 옮기고(이름은 새 값으로), `max`개를 넘으면 뒤를 버린다.
 */
export function addRecentStock(list: StockRef[], stock: StockRef, max: number): StockRef[] {
  if (max <= 0) return [];
  return [stock, ...list.filter((s) => s.code !== stock.code)].slice(0, max);
}

/** localStorage 문자열을 목록으로. 깨졌거나 모양이 다르면 빈 배열(잘못된 항목만 버린다) */
export function parseRecentStocks(raw: string | null | undefined): StockRef[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (s): s is StockRef =>
          typeof s === 'object' &&
          s !== null &&
          typeof (s as StockRef).code === 'string' &&
          typeof (s as StockRef).name === 'string',
      )
      .map((s) => ({ code: s.code, name: s.name }));
  } catch {
    return [];
  }
}

const NO_MATCH = 3;

/**
 * 자동완성 후보를 줄 세운다: 이름이 검색어와 같은 것 → 이름·코드가 검색어로 시작하는 것 →
 * 이름에 검색어가 든 것. 같은 묶음 안에서는 이름이 짧은 것(더 가까운 것)이 먼저다.
 * 어디에도 맞지 않는 후보는 버리고, 코드가 겹치는 후보는 하나만 남긴다.
 */
export function rankStockSuggestions<T extends StockRef>(query: string, stocks: T[], limit: number): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const score = (s: T): number => {
    const name = s.name.toLowerCase();
    if (name === q || s.code.toLowerCase() === q) return 0;
    if (name.startsWith(q) || s.code.toLowerCase().startsWith(q)) return 1;
    if (name.includes(q)) return 2;
    return NO_MATCH;
  };

  const seen = new Set<string>();
  return stocks
    .filter((s) => (seen.has(s.code) ? false : (seen.add(s.code), true)))
    .map((s) => ({ s, rank: score(s) }))
    .filter((x) => x.rank !== NO_MATCH)
    .sort((a, b) => a.rank - b.rank || a.s.name.length - b.s.name.length || a.s.name.localeCompare(b.s.name, 'ko'))
    .slice(0, Math.max(0, limit))
    .map((x) => x.s);
}
