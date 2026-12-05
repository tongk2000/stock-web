// 캔들 차트의 패널 높이 계산(가격 패널 + 서브 패널). 저장된 서브 패널 높이와 차트 높이만으로 정해지는 순수 함수.

export const TIMESCALE_H = 28;
export const MIN_PRICE_H = 150;

export interface PaneLayout {
  /** 시간축을 뺀 패널 영역 높이 */
  paneArea: number;
  /** 켜진 서브 패널 높이(쌓이는 순서대로) */
  subH: number[];
  /** 가격 패널 높이 */
  priceH: number;
}

/**
 * chartHeight: 차트 전체 높이, rawH: 저장된(또는 기본) 서브 패널 높이.
 * 서브 패널 합이 넘치면 비율대로 줄이고 가격 패널은 나머지 전부를 가진다.
 */
export function calcPaneLayout(chartHeight: number, rawH: number[]): PaneLayout {
  const PANE_AREA = chartHeight - TIMESCALE_H;
  const rawSubTotal = rawH.reduce((a, b) => a + b, 0);

  // 서브 패널 합계가 허용 범위를 초과하면 비율에 맞게 스케일
  // → 합계가 항상 PANE_AREA와 일치해 lwc 내부 정규화가 발생하지 않음
  const maxSubH = PANE_AREA - MIN_PRICE_H;
  const scale   = rawSubTotal > maxSubH && rawSubTotal > 0 ? maxSubH / rawSubTotal : 1;
  const subH    = rawH.map((h) => Math.round(h * scale));
  const subTotal = subH.reduce((a, b) => a + b, 0);

  // 가격 패널 = 나머지 전부 (항상 >= MIN_PRICE_H, lwc 정규화 없음)
  const priceH = PANE_AREA - subTotal;

  return { paneArea: PANE_AREA, subH, priceH };
}

/** 서브 패널 legend의 처음 top 위치(패널 윗변). 가격 패널 아래부터 차례로 쌓는다 */
export function legendTops(priceH: number, subH: number[]): number[] {
  const tops: number[] = [];
  let y = priceH;
  subH.forEach((h) => { tops.push(y); y += h; });
  return tops;
}
