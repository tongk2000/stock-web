/**
 * localStorage에 JSON으로 저장한 설정 객체를 기본값과 병합하는 순수 함수.
 *
 * 저장된 옛 설정에 없는 키는 기본값으로 채운다. 차트 지표 설정(`components/stock/StockChartSection.tsx`의 `loadIndicators`)이 쓴다.
 */

/** 저장 문자열을 기본값 위에 얹는다. 비었거나 JSON이 깨졌으면 `defaults`를 그대로 돌려준다 */
export function mergeStoredSettings<T extends object>(defaults: T, raw: string | null): T {
  if (!raw) return defaults;
  try {
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}
