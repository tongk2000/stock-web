// 캔들 차트 서브 패널 좌상단 legend div를 래퍼에 만들고, 패널 높이가 바뀌면 위치를 다시 잡는다.

import type { IChartApi } from 'lightweight-charts';
import type { ShortSalePoint, CreditPoint } from '@/lib/short-credit';
import { shortLegend, creditLegend } from '@/lib/chart-format';
import { legendTops } from '@/lib/chart-layout';
import type { ChartTheme, SubPane } from './chart-constants';

export type PaneLegends = Partial<Record<SubPane, HTMLDivElement>>;

export interface PaneLegendHandle {
  legends: PaneLegends;
  /** 패널 드래그 / 리사이즈 후 legend top 위치 재계산 */
  repositionLegends: () => void;
  /** 패널 legend 제거 (effect cleanup) */
  removeLegends: () => void;
}

export function createPaneLegends(
  wrapper: HTMLDivElement,
  chart: IChartApi,
  theme: ChartTheme,
  active: SubPane[],
  priceH: number,
  subH: number[],
  shortSales: ShortSalePoint[],
  credit: CreditPoint[],
): PaneLegendHandle {
  // 보조지표 패널 좌상단 legend div — 래퍼 div에 직접 붙여 pane DOM 의존성 제거
  const mkLegend = (topY: number): HTMLDivElement => {
    const d = document.createElement('div');
    d.style.cssText = `position:absolute;top:${topY + 4}px;left:4px;z-index:20;font-size:11px;color:${theme.text};opacity:0.8;pointer-events:none;white-space:nowrap;`;
    wrapper.appendChild(d);
    return d;
  };
  const legends: PaneLegends = {};
  const tops = legendTops(priceH, subH);
  active.forEach((k, i) => { legends[k] = mkLegend(tops[i]); });

  // 처음에는 마지막 점을 보여 준다(크로스헤어를 움직이면 그 봉 값으로 바뀜)
  if (legends.short) legends.short.innerHTML = shortLegend(shortSales[shortSales.length - 1]);
  if (legends.credit) legends.credit.innerHTML = creditLegend(credit[credit.length - 1]);

  // 패널 드래그 / 리사이즈 후 legend top 위치 재계산
  const repositionLegends = () => {
    const panes = chart.panes();
    let cumY = panes[0].getHeight();
    active.forEach((k, i) => {
      const lg = legends[k];
      if (lg) lg.style.top = `${cumY + 4}px`;
      cumY += panes[i + 1]?.getHeight() ?? 0;
    });
  };

  const removeLegends = () => {
    Object.values(legends).forEach(lg => lg?.remove());
  };

  return { legends, repositionLegends, removeLegends };
}
