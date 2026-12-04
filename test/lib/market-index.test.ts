import { describe, expect, it } from 'vitest';
import {
  directionOf,
  downsample,
  isDomesticIndexCode,
  parseIndexCandles,
  parseIndexIntegration,
  parseIndexQuote,
  parseIntraday,
} from '@/lib/market-index';

describe('isDomesticIndexCode', () => {
  it('국내 지수 코드만 통과', () => {
    expect(isDomesticIndexCode('KOSPI')).toBe(true);
    expect(isDomesticIndexCode('KOSDAQ')).toBe(true);
    expect(isDomesticIndexCode('KPI200')).toBe(true);
  });

  it('소문자·해외 지수·빈 문자열은 거부', () => {
    expect(isDomesticIndexCode('kospi')).toBe(false);
    expect(isDomesticIndexCode('.DJI')).toBe(false);
    expect(isDomesticIndexCode('')).toBe(false);
  });
});

describe('directionOf', () => {
  it('부호로 방향을 정한다', () => {
    expect(directionOf(1.2)).toBe('up');
    expect(directionOf(-0.01)).toBe('down');
    expect(directionOf(0)).toBe('flat');
    expect(directionOf(Number.NaN)).toBe('flat');
  });
});

describe('parseIndexQuote', () => {
  it('국내 지수 기본 응답을 숫자로 읽고 짧은 이름을 붙인다', () => {
    const q = parseIndexQuote(
      {
        stockName: '코스피',
        closePrice: '5,340.26',
        compareToPreviousClosePrice: '-178.01',
        fluctuationsRatio: '-3.23',
        marketStatus: 'OPEN',
        localTradedAt: '2026-12-04T13:16:00+09:00',
      },
      'KOSPI',
    );
    expect(q).toEqual({
      code: 'KOSPI',
      name: '코스피',
      value: 5340.26,
      change: -178.01,
      changeRate: -3.23,
      marketStatus: 'OPEN',
      tradedAt: '2026-12-04T13:16:00+09:00',
    });
  });

  it('해외 지수는 정해 둔 짧은 이름을 쓰고 장 상태가 없으면 빈 문자열', () => {
    const q = parseIndexQuote(
      { indexName: '나스닥 종합', closePrice: '24,773.02', compareToPreviousClosePrice: '84.01', fluctuationsRatio: '0.34' },
      '.IXIC',
    );
    expect(q?.name).toBe('나스닥');
    expect(q?.value).toBe(24773.02);
    expect(q?.change).toBe(84.01);
    expect(q?.marketStatus).toBe('');
  });

  it('환율은 등락 폭을 fluctuations에서 읽는다', () => {
    const q = parseIndexQuote(
      { name: '미국 USD', closePrice: '1,316.20', fluctuations: '-4.80', fluctuationsRatio: '-0.36' },
      'FX_USDKRW',
    );
    expect(q?.name).toBe('달러/원');
    expect(q?.change).toBe(-4.8);
  });

  it('정해 둔 이름이 없으면 응답의 이름, 그것도 없으면 코드', () => {
    expect(parseIndexQuote({ stockName: '코스피 100', closePrice: '1.00' }, 'KPI100')?.name).toBe('코스피 100');
    expect(parseIndexQuote({ closePrice: '1.00' }, 'XYZ')?.name).toBe('XYZ');
  });

  it('값이 없으면 null', () => {
    expect(parseIndexQuote(null, 'KOSPI')).toBeNull();
    expect(parseIndexQuote(undefined, 'KOSPI')).toBeNull();
    expect(parseIndexQuote({}, 'KOSPI')).toBeNull();
    expect(parseIndexQuote({ closePrice: '' }, 'KOSPI')).toBeNull();
  });
});

describe('parseIndexIntegration', () => {
  const raw = {
    totalInfos: [
      { code: 'lastClosePrice', value: '5,518.27' },
      { code: 'openPrice', value: '5,619.51' },
      { code: 'highPrice', value: '5,682.55' },
      { code: 'lowPrice', value: '5,339.36' },
      { code: 'accumulatedTradingVolume', value: '177,011천주' },
      { code: 'accumulatedTradingValue', value: '17,432,147백만' },
      { code: 'highPriceOf52Weeks', value: '9,385.59' },
      { code: 'lowPriceOf52Weeks', value: '3,975.50' },
    ],
    dealTrendInfo: { personalValue: '-8,036', foreignValue: '0', institutionalValue: '+7,668' },
    upDownStockInfo: {
      upperCount: '6',
      riseCount: '305',
      lowerCount: '0',
      fallCount: '1,381',
      steadyCount: '64',
    },
  };

  it('시세 요약을 숫자로 읽는다(거래량은 천주, 대금은 원)', () => {
    const d = parseIndexIntegration(raw);
    expect(d.prevClose).toBe(5518.27);
    expect(d.open).toBe(5619.51);
    expect(d.high).toBe(5682.55);
    expect(d.low).toBe(5339.36);
    expect(d.volume).toBe(177011);
    expect(d.tradingValue).toBe(17_432_147_000_000);
    expect(d.high52w).toBe(9385.59);
    expect(d.low52w).toBe(3975.5);
  });

  it('투자자별 순매수의 부호와 콤마를 읽는다', () => {
    expect(parseIndexIntegration(raw).investors).toEqual({
      individual: -8036,
      foreign: 0,
      institution: 7668,
    });
  });

  it('등락 종목 수를 읽는다', () => {
    expect(parseIndexIntegration(raw).breadth).toEqual({
      up: 305,
      down: 1381,
      flat: 64,
      upperLimit: 6,
      lowerLimit: 0,
    });
  });

  it('응답이 없거나 비어 있으면 전부 null', () => {
    for (const empty of [null, undefined, {}]) {
      const d = parseIndexIntegration(empty);
      expect(d.prevClose).toBeNull();
      expect(d.tradingValue).toBeNull();
      expect(d.investors).toBeNull();
      expect(d.breadth).toBeNull();
    }
  });
});

describe('downsample', () => {
  const points = Array.from({ length: 10 }, (_, i) => i);

  it('상한보다 적으면 그대로', () => {
    expect(downsample(points, 10)).toBe(points);
    expect(downsample(points, 20)).toBe(points);
  });

  it('일정 간격으로 줄이고 마지막 점은 남긴다', () => {
    expect(downsample(points, 5)).toEqual([0, 2, 4, 6, 8, 9]);
    expect(downsample(points, 3)).toEqual([0, 4, 8, 9]);
  });

  it('마지막 점이 이미 뽑혔으면 두 번 넣지 않는다', () => {
    expect(downsample([0, 1, 2, 3, 4], 3)).toEqual([0, 2, 4]);
  });

  it('상한이 0 이하면 빈 배열', () => {
    expect(downsample(points, 0)).toEqual([]);
  });
});

describe('parseIntraday', () => {
  it('분봉 시각을 HHmm으로 줄인다', () => {
    expect(
      parseIntraday([
        { localDateTime: '20261204090000', currentPrice: 5607.8 },
        { localDateTime: '20261204131900', currentPrice: 5332.85 },
      ]),
    ).toEqual([
      { t: '0900', v: 5607.8 },
      { t: '1319', v: 5332.85 },
    ]);
  });

  it('없으면 빈 배열, 값이 숫자가 아닌 점은 버린다', () => {
    expect(parseIntraday(null)).toEqual([]);
    expect(parseIntraday(undefined)).toEqual([]);
    expect(
      parseIntraday([{ localDateTime: '20261204090000', currentPrice: Number.NaN }]),
    ).toEqual([]);
  });
});

describe('parseIndexCandles', () => {
  it('일봉을 차트용 Candle로 바꾼다', () => {
    expect(
      parseIndexCandles([
        {
          localDate: '20261204',
          closePrice: 5347.4,
          openPrice: 5619.51,
          highPrice: 5682.55,
          lowPrice: 5338.49,
          accumulatedTradingVolume: 177505,
        },
      ]),
    ).toEqual([
      { date: '2026-12-04', open: 5619.51, high: 5682.55, low: 5338.49, close: 5347.4, volume: 177505 },
    ]);
  });

  it('날짜 모양이 아니거나 없으면 버린다', () => {
    expect(parseIndexCandles(null)).toEqual([]);
    expect(
      parseIndexCandles([
        {
          localDate: '2026-12-04',
          closePrice: 1,
          openPrice: 1,
          highPrice: 1,
          lowPrice: 1,
          accumulatedTradingVolume: 0,
        },
      ]),
    ).toEqual([]);
  });
});
