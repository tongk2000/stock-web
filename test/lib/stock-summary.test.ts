import { describe, expect, it } from 'vitest';
import {
  formatKrwUnits,
  parseKrwText,
  parseOrderBook,
  parsePeer,
  parseStockSummary,
  rangePosition,
  recommLabel,
  upsidePercent,
} from '@/lib/stock-summary';

const AT = '2026-12-04T05:00:00.000Z';

/** 네이버 integration 응답(삼성전자, 필요한 것만) */
const INTEGRATION = {
  itemCode: '005930',
  stockName: '삼성전자',
  stockEndType: 'stock',
  totalInfos: [
    { code: 'lastClosePrice', value: '201,000' },
    { code: 'openPrice', value: '206,000' },
    { code: 'highPrice', value: '212,000' },
    { code: 'lowPrice', value: '192,200' },
    { code: 'accumulatedTradingVolume', value: '29,723,455' },
    { code: 'accumulatedTradingValue', value: '6조 169억' },
    { code: 'marketValue', value: '1,140조 6,090억' },
    { code: 'foreignRate', value: '46.06%' },
    { code: 'highPriceOf52Weeks', value: '380,000' },
    { code: 'lowPriceOf52Weeks', value: '102,700' },
    { code: 'per', value: '6.13배' },
    { code: 'eps', value: '31,809원' },
    { code: 'cnsPer', value: '4.29배' },
    { code: 'cnsEps', value: '45,487원' },
    { code: 'pbr', value: '2.10배' },
    { code: 'bps', value: '92,903원' },
    { code: 'dividendYieldRatio', value: '2.94%' },
    { code: 'dividend', value: '5,913원' },
  ],
  consensusInfo: { createDate: '2026-12-03', recommMean: '4.00', priceTargetMean: '458,182' },
  industryCode: '278',
  industryCompareInfo: [
    {
      itemCode: '000660',
      stockName: 'SK하이닉스',
      closePrice: '1,289,000',
      compareToPreviousClosePrice: '-48,000',
      fluctuationsRatio: '-3.59',
      marketValue: '911,064,030',
      stockExchangeType: { nameKor: '코스피' },
    },
    // 자기 자신이 섞여 와도 뺀다
    { itemCode: '005930', stockName: '삼성전자', closePrice: '194,700', marketValue: '1' },
    // 코드나 이름이 없으면 버린다
    { stockName: '이름만' },
  ],
};

const BASIC = {
  closePrice: '194,700',
  compareToPreviousClosePrice: '-6,300',
  fluctuationsRatio: '-3.13',
  marketStatus: 'OPEN',
  localTradedAt: '2026-12-04T13:55:21+09:00',
};

describe('parseStockSummary', () => {
  it('정상 응답을 숫자로 읽는다(배·원·%·조억 단위)', () => {
    const s = parseStockSummary('005930', INTEGRATION, BASIC, AT);
    expect(s).toEqual({
      code: '005930',
      name: '삼성전자',
      endType: 'stock',
      price: 194700,
      change: -6300,
      changeRate: -3.13,
      marketStatus: 'OPEN',
      tradedAt: '2026-12-04T13:55:21+09:00',
      prevClose: 201000,
      open: 206000,
      high: 212000,
      low: 192200,
      volume: 29723455,
      tradingValue: 6_016_900_000_000,
      marketCap: 1_140_609_000_000_000,
      foreignRate: 46.06,
      high52w: 380000,
      low52w: 102700,
      per: 6.13,
      eps: 31809,
      cnsPer: 4.29,
      cnsEps: 45487,
      pbr: 2.1,
      bps: 92903,
      dividendYield: 2.94,
      dividend: 5913,
      consensus: { targetPrice: 458182, recommMean: 4, date: '2026-12-03' },
      industryCode: '278',
      peers: [
        {
          code: '000660',
          name: 'SK하이닉스',
          market: '코스피',
          price: 1289000,
          change: -48000,
          changeRate: -3.59,
          marketCap: 911_064_030_000_000,
        },
      ],
      fetchedAt: AT,
    });
  });

  it('없는 code는 null, "N/A"·"-"도 null, 적자 EPS는 음수로', () => {
    const s = parseStockSummary(
      '293490',
      {
        stockName: '카카오게임즈',
        totalInfos: [
          { code: 'lastClosePrice', value: '12,200' },
          { code: 'per', value: 'N/A' },
          { code: 'eps', value: '-1,972원' },
          { code: 'cnsPer', value: '-9.21배' },
          { code: 'dividendYieldRatio', value: 'N/A' },
          { code: 'dividend', value: '-' },
          { code: 'openPrice', value: '0' },
        ],
      },
      BASIC,
      AT,
    );
    expect(s).not.toBeNull();
    expect(s!.prevClose).toBe(12200);
    expect(s!.per).toBeNull();
    expect(s!.eps).toBe(-1972);
    expect(s!.cnsPer).toBe(-9.21);
    expect(s!.dividendYield).toBeNull();
    expect(s!.dividend).toBeNull();
    // 장 전의 0 시가는 값 없음
    expect(s!.open).toBeNull();
    // 응답에 없던 것
    expect(s!.marketCap).toBeNull();
    expect(s!.foreignRate).toBeNull();
    expect(s!.high52w).toBeNull();
    expect(s!.endType).toBe('');
    expect(s!.consensus).toBeNull();
    expect(s!.industryCode).toBeNull();
    expect(s!.peers).toEqual([]);
  });

  it('ETF처럼 컨센서스가 null이면 consensus도 null, 값이 모두 비면 null', () => {
    const etf = parseStockSummary('069500', { totalInfos: [], consensusInfo: null }, BASIC, AT);
    expect(etf!.consensus).toBeNull();
    const empty = parseStockSummary(
      '069500',
      { totalInfos: [], consensusInfo: { createDate: '2026-12-03', recommMean: '0', priceTargetMean: 'N/A' } },
      BASIC,
      AT,
    );
    expect(empty!.consensus).toBeNull();
  });

  it('basic이 없으면 현재가·등락만 비운다', () => {
    const s = parseStockSummary('005930', INTEGRATION, null, AT);
    expect(s!.price).toBeNull();
    expect(s!.change).toBeNull();
    expect(s!.changeRate).toBeNull();
    expect(s!.marketStatus).toBe('');
    expect(s!.tradedAt).toBe('');
    expect(s!.per).toBe(6.13);
  });

  it('integration이 없거나 totalInfos가 배열이 아니면 null', () => {
    expect(parseStockSummary('005930', null, BASIC, AT)).toBeNull();
    expect(parseStockSummary('005930', undefined, BASIC, AT)).toBeNull();
    expect(parseStockSummary('005930', {}, BASIC, AT)).toBeNull();
  });
});

describe('parsePeer', () => {
  it('시가총액은 백만원 단위를 원으로', () => {
    expect(parsePeer({ itemCode: '035420', stockName: 'NAVER', marketValue: '26,008,468' })!.marketCap).toBe(
      26_008_468_000_000,
    );
  });

  it('값이 비면 null, 시장 이름이 없으면 빈 문자열', () => {
    expect(parsePeer({ itemCode: '035420', stockName: 'NAVER', marketValue: '-', closePrice: '' })).toEqual({
      code: '035420',
      name: 'NAVER',
      market: '',
      price: null,
      change: null,
      changeRate: null,
      marketCap: null,
    });
    expect(parsePeer(null)).toBeNull();
    expect(parsePeer({ itemCode: '035420' })).toBeNull();
  });
});

describe('parseKrwText', () => {
  it('조·억·만 단위를 더한다', () => {
    expect(parseKrwText('1,140조 6,090억')).toBe(1_140_609_000_000_000);
    expect(parseKrwText('277억')).toBe(27_700_000_000);
    expect(parseKrwText('3,456만')).toBe(34_560_000);
    expect(parseKrwText('1억 2,000만')).toBe(120_000_000);
  });

  it('단위가 없으면 그대로, 못 읽으면 null', () => {
    expect(parseKrwText('1,234')).toBe(1234);
    expect(parseKrwText('N/A')).toBeNull();
    expect(parseKrwText('')).toBeNull();
    expect(parseKrwText(undefined)).toBeNull();
  });
});

describe('parseOrderBook', () => {
  it('키 이름(sellInfo·buyInfos)을 읽고 둘 다 비싼 가격부터 늘어놓는다', () => {
    const ob = parseOrderBook(
      {
        lastClosePrice: 201000,
        totalSell: '58,636',
        totalBuy: '40,463',
        // 일부러 섞인 순서로 준다
        sellInfo: [
          { price: '194,700', count: '5,230', rate: 30 },
          { price: '195,000', count: '1,715', rate: 10 },
          { price: '194,800', count: '1,682', rate: 9 },
        ],
        buyInfos: [
          { price: '194,400', count: '10,826', rate: 63 },
          { price: '194,500', count: '4,354', rate: 25 },
        ],
      },
      AT,
    );
    expect(ob).toEqual({
      prevClose: 201000,
      asks: [
        { price: 195000, quantity: 1715 },
        { price: 194800, quantity: 1682 },
        { price: 194700, quantity: 5230 },
      ],
      bids: [
        { price: 194500, quantity: 4354 },
        { price: 194400, quantity: 10826 },
      ],
      totalAsk: 58636,
      totalBid: 40463,
      fetchedAt: AT,
    });
  });

  it('가격 0 단계는 버리고, 총 잔량이 없으면 단계 합으로', () => {
    const ob = parseOrderBook(
      {
        lastClosePrice: '12,200',
        sellInfo: [
          { price: '0', count: '0' },
          { price: '11,860', count: '572' },
        ],
        buyInfos: null,
      },
      AT,
    );
    expect(ob!.prevClose).toBe(12200);
    expect(ob!.asks).toEqual([{ price: 11860, quantity: 572 }]);
    expect(ob!.bids).toEqual([]);
    expect(ob!.totalAsk).toBe(572);
    expect(ob!.totalBid).toBe(0);
  });

  it('응답이 없으면 null, 전일 종가가 없으면 null', () => {
    expect(parseOrderBook(null)).toBeNull();
    expect(parseOrderBook(undefined)).toBeNull();
    expect(parseOrderBook({}, AT)).toEqual({
      prevClose: null,
      asks: [],
      bids: [],
      totalAsk: 0,
      totalBid: 0,
      fetchedAt: AT,
    });
  });
});

describe('rangePosition', () => {
  it('범위 안의 위치를 0~1로', () => {
    expect(rangePosition(150, 100, 200)).toBe(0.5);
    expect(rangePosition(100, 100, 200)).toBe(0);
    expect(rangePosition(200, 100, 200)).toBe(1);
  });

  it('범위 밖은 끝에 붙인다', () => {
    expect(rangePosition(50, 100, 200)).toBe(0);
    expect(rangePosition(250, 100, 200)).toBe(1);
  });

  it('값이 없거나 범위가 0·거꾸로면 null', () => {
    expect(rangePosition(null, 100, 200)).toBeNull();
    expect(rangePosition(150, null, 200)).toBeNull();
    expect(rangePosition(150, 100, undefined)).toBeNull();
    expect(rangePosition(100, 100, 100)).toBeNull();
    expect(rangePosition(150, 200, 100)).toBeNull();
  });
});

describe('upsidePercent', () => {
  it('목표가의 현재가 대비 괴리율', () => {
    expect(upsidePercent(150, 100)).toBe(50);
    expect(upsidePercent(80, 100)).toBe(-20);
    expect(upsidePercent(100, 100)).toBe(0);
  });

  it('값이 없거나 현재가가 0 이하면 null', () => {
    expect(upsidePercent(null, 100)).toBeNull();
    expect(upsidePercent(150, null)).toBeNull();
    expect(upsidePercent(150, 0)).toBeNull();
    expect(upsidePercent(150, -1)).toBeNull();
  });
});

describe('recommLabel', () => {
  it('가장 가까운 칸 이름', () => {
    expect(recommLabel(4)).toBe('매수');
    expect(recommLabel(3.55)).toBe('매수');
    expect(recommLabel(3.49)).toBe('중립');
    expect(recommLabel(1)).toBe('적극매도');
    expect(recommLabel(5)).toBe('적극매수');
  });

  it('범위 밖은 끝 칸, 값이 없으면 null', () => {
    expect(recommLabel(0)).toBe('적극매도');
    expect(recommLabel(7)).toBe('적극매수');
    expect(recommLabel(null)).toBeNull();
    expect(recommLabel(Number.NaN)).toBeNull();
  });
});

describe('formatKrwUnits', () => {
  it('조·억을 네이버처럼 띄어 쓴다', () => {
    expect(formatKrwUnits(1_140_609_000_000_000)).toBe('1,140조 6,090억');
    expect(formatKrwUnits(6_016_900_000_000)).toBe('6조 169억');
    expect(formatKrwUnits(2_000_000_000_000)).toBe('2조');
    expect(formatKrwUnits(27_700_000_000)).toBe('277억');
    expect(formatKrwUnits(100_000_000)).toBe('1억');
  });

  it('1억 미만은 만, 1만 미만은 그대로, 음수는 부호', () => {
    expect(formatKrwUnits(34_560_000)).toBe('3,456만');
    expect(formatKrwUnits(1234)).toBe('1,234');
    expect(formatKrwUnits(0)).toBe('0');
    expect(formatKrwUnits(-27_700_000_000)).toBe('-277억');
  });

  it('값이 없으면 -', () => {
    expect(formatKrwUnits(null)).toBe('-');
    expect(formatKrwUnits(undefined)).toBe('-');
    expect(formatKrwUnits(Number.NaN)).toBe('-');
  });
});
