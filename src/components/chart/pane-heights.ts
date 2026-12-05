// 캔들 차트 서브 패널 높이를 localStorage에 읽고 쓰는 도우미(패널마다 PANE_KEYS의 독립 키).
// 저장은 드래그를 끝낼 때만 한다(모바일 onSepEnd, 데스크톱 mouseup). effect cleanup에서 저장하지 않는다.

import type { IChartApi } from 'lightweight-charts';
import { PANE_KEYS, type SubPane } from './chart-constants';

export function loadPaneH(key: string, def: number): number {
  try {
    const v = Number(localStorage.getItem(key));
    // 드래그 최소 높이(50) 미만·숫자 아님은 레이아웃 전 값이 저장된 것으로 보고 기본값을 쓴다
    return Number.isFinite(v) && v >= 50 ? v : def;
  } catch { return def; }
}
export function savePaneH(key: string, h: number) {
  try { localStorage.setItem(key, String(h)); } catch { /* ignore */ }
}

/** 켜진 서브 패널(active, 쌓인 순서) 높이를 각자 키로 저장하는 함수를 만든다. 이벤트 리스너로 등록·해제하므로 같은 함수 객체를 돌려준다 */
export function createSaveSubHeights(chart: IChartApi, active: SubPane[]): () => void {
  // 켜진 서브 패널 높이를 각자 키로 저장
  const saveSubHeights = () => {
    const panes = chart.panes();
    active.forEach((k, i) => {
      const p = panes[i + 1];
      if (p) savePaneH(PANE_KEYS[k], p.getHeight());
    });
  };
  return saveSubHeights;
}
