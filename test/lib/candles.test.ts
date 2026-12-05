import { describe, expect, it } from 'vitest';
import { mergeCandles } from '@/lib/candles';
import type { Candle } from '@/types/stock';

const c = (date: string, open: number, high: number, low: number, close: number, volume: number): Candle =>
  ({ date, open, high, low, close, volume });

describe('mergeCandles', () => {
  it('빈 배열이면 빈 배열', () => {
    expect(mergeCandles([], [])).toEqual([]);
    expect(mergeCandles([], [c('2026-01-02', 1, 2, 1, 2, 10)])).toEqual([]);
  });

  it('NXT가 없는 날은 KRX 봉을 그대로 쓴다', () => {
    const k = c('2026-01-02', 100, 110, 90, 105, 1000);
    expect(mergeCandles([k], [])).toEqual([k]);
    expect(mergeCandles([k], [])[0]).toBe(k);
  });

  it('같은 날은 고가 max, 저가 min, 거래량 합, 시가·종가는 KRX', () => {
    const merged = mergeCandles(
      [c('2026-01-02', 100, 110, 90, 105, 1000)],
      [c('2026-01-02', 101, 115, 85, 106, 200)],
    );
    expect(merged).toEqual([c('2026-01-02', 100, 115, 85, 105, 1200)]);
  });

  it('KRX 날짜만 남기고 NXT에만 있는 날은 버린다(순서는 KRX)', () => {
    const merged = mergeCandles(
      [c('2026-01-02', 100, 110, 90, 105, 1000), c('2026-01-05', 105, 108, 100, 107, 500)],
      [c('2026-01-05', 106, 107, 99, 106, 0), c('2026-01-06', 1, 1, 1, 1, 1)],
    );
    expect(merged.map((m) => m.date)).toEqual(['2026-01-02', '2026-01-05']);
    expect(merged[1]).toEqual(c('2026-01-05', 105, 108, 99, 107, 500));
  });
});
