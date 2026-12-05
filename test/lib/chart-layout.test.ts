import { describe, expect, it } from 'vitest';
import { calcPaneLayout, legendTops, MIN_PRICE_H, TIMESCALE_H } from '@/lib/chart-layout';

describe('calcPaneLayout', () => {
  it('서브 패널이 없으면 가격 패널이 패널 영역 전부', () => {
    expect(calcPaneLayout(450, [])).toEqual({ paneArea: 450 - TIMESCALE_H, subH: [], priceH: 450 - TIMESCALE_H });
  });

  it('합이 허용 범위 안이면 저장 높이 그대로', () => {
    const r = calcPaneLayout(590, [100, 80]);
    expect(r.subH).toEqual([100, 80]);
    expect(r.priceH).toBe(590 - TIMESCALE_H - 180);
  });

  it('합이 넘치면 비율대로 줄여 가격 패널을 최소 높이로 남긴다', () => {
    // 패널 영역 422, 서브 최대 272, 원래 합 400 → 0.68배
    const r = calcPaneLayout(450, [100, 100, 100, 100]);
    expect(r.subH).toEqual([68, 68, 68, 68]);
    expect(r.priceH).toBe(422 - 272);
    expect(r.priceH).toBe(MIN_PRICE_H);
  });

  it('반올림 때문에 가격 패널이 최소 높이와 조금 다를 수 있다', () => {
    const r = calcPaneLayout(450, [100, 100, 100]);
    // 272/300 배 → 90.67 → 91씩
    expect(r.subH).toEqual([91, 91, 91]);
    expect(r.priceH).toBe(422 - 273);
  });

  it('합이 0이면 줄이지 않는다', () => {
    expect(calcPaneLayout(100, [0, 0]).subH).toEqual([0, 0]);
  });
});

describe('legendTops', () => {
  it('가격 패널 아래부터 패널 높이를 차례로 더한다', () => {
    expect(legendTops(300, [100, 50, 80])).toEqual([300, 400, 450]);
  });
  it('빈 배열', () => {
    expect(legendTops(300, [])).toEqual([]);
  });
});
