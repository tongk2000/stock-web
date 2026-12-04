import { describe, expect, it } from 'vitest';
import {
  liveToRankingRows,
  parseLiveStock,
  parseMarketNews,
  parseStockGroup,
  type LiveStock,
} from '@/lib/naver-stocks';

const rawStock = {
  itemCode: '005930',
  stockName: '삼성전자',
  stockEndType: 'stock',
  sosok: '0',
  closePriceRaw: '195100',
  compareToPreviousClosePriceRaw: '-5900',
  fluctuationsRatio: '-2.94',
  accumulatedTradingVolumeRaw: '18225449',
  accumulatedTradingValueRaw: '3676401000000',
  marketValueRaw: '1140608956420800',
};

describe('parseLiveStock', () => {
  it('Raw 숫자 문자열을 숫자로 읽는다', () => {
    expect(parseLiveStock(rawStock)).toEqual({
      code: '005930',
      name: '삼성전자',
      market: 'KOSPI',
      price: 195100,
      change: -5900,
      changeRate: -2.94,
      volume: 18225449,
      tradingValue: 3676401000000,
      marketCap: 1140608956420800,
      isStock: true,
    });
  });

  it('sosok 1은 코스닥, ETF는 isStock이 false', () => {
    const s = parseLiveStock({ ...rawStock, sosok: '1', stockEndType: 'etf' });
    expect(s?.market).toBe('KOSDAQ');
    expect(s?.isStock).toBe(false);
  });

  it('빠진 숫자는 0, 시가총액은 null', () => {
    const s = parseLiveStock({ itemCode: '0115H0', stockName: '삼성스팩13호', closePriceRaw: '2000' });
    expect(s).toMatchObject({ change: 0, changeRate: 0, volume: 0, tradingValue: 0, marketCap: null });
  });

  it('코드·이름·현재가가 없으면 null', () => {
    expect(parseLiveStock(null)).toBeNull();
    expect(parseLiveStock({ ...rawStock, itemCode: undefined })).toBeNull();
    expect(parseLiveStock({ ...rawStock, stockName: '' })).toBeNull();
    expect(parseLiveStock({ ...rawStock, closePriceRaw: undefined })).toBeNull();
    expect(parseLiveStock({ ...rawStock, closePriceRaw: 'N/A' })).toBeNull();
  });
});

describe('parseStockGroup', () => {
  it('업종·테마 한 줄을 읽는다', () => {
    expect(
      parseStockGroup({
        no: 298,
        name: '가정용기기와용품',
        totalCount: 20,
        changeRate: '3.09',
        riseCount: 6,
        fallCount: 13,
        steadyCount: 1,
      }),
    ).toEqual({ no: 298, name: '가정용기기와용품', changeRate: 3.09, total: 20, up: 6, down: 13, flat: 1 });
  });

  it('번호 0도 받아들이고, 번호·이름이 없으면 null', () => {
    expect(parseStockGroup({ no: 0, name: '기타' })?.no).toBe(0);
    expect(parseStockGroup({ name: '이름만' })).toBeNull();
    expect(parseStockGroup({ no: 1 })).toBeNull();
    expect(parseStockGroup(undefined)).toBeNull();
  });
});

describe('parseMarketNews', () => {
  it('기사 주소와 KST 시각을 만든다', () => {
    expect(
      parseMarketNews({
        oid: '366',
        aid: '0001209451',
        tit: '&quot;AI 투자금&quot; 회수',
        subcontent: ' 요약 문장 ',
        ohnm: '조선비즈',
        dt: '20261204134015',
        thumbUrl: 'https://imgnews.pstatic.net/a.jpg',
      }),
    ).toEqual({
      id: '366-0001209451',
      title: '"AI 투자금" 회수',
      summary: '요약 문장',
      press: '조선비즈',
      publishedAt: '2026-12-04T13:40:15+09:00',
      imageUrl: 'https://imgnews.pstatic.net/a.jpg',
      url: 'https://n.news.naver.com/mnews/article/366/0001209451',
    });
  });

  it('초가 없는 시각은 00초, 모양이 다르면 빈 문자열, 썸네일이 없으면 null', () => {
    const base = { oid: '1', aid: '2', tit: '제목' };
    expect(parseMarketNews({ ...base, dt: '202612041340' })?.publishedAt).toBe('2026-12-04T13:40:00+09:00');
    expect(parseMarketNews({ ...base, dt: '2026-12-04' })?.publishedAt).toBe('');
    expect(parseMarketNews(base)?.imageUrl).toBeNull();
    expect(parseMarketNews(base)?.summary).toBe('');
  });

  it('oid·aid·제목이 없으면 null', () => {
    expect(parseMarketNews({ aid: '2', tit: '제목' })).toBeNull();
    expect(parseMarketNews({ oid: '1', tit: '제목' })).toBeNull();
    expect(parseMarketNews({ oid: '1', aid: '2' })).toBeNull();
    expect(parseMarketNews(null)).toBeNull();
  });
});

describe('liveToRankingRows', () => {
  const stock: LiveStock = {
    code: '005930',
    name: '삼성전자',
    market: 'KOSPI',
    price: 195100,
    change: -5900,
    changeRate: -2.94,
    volume: 18225449,
    tradingValue: 3676401000000,
    marketCap: 1140608956420800,
    isStock: true,
  };

  it('거래대금이 메트릭이면 현재가·등락이 보조 열', () => {
    expect(liveToRankingRows([stock], 'value')).toEqual([
      {
        code: '005930',
        name: '삼성전자',
        market: 'KOSPI',
        metric: '3.68조',
        metricTone: 'neutral',
        secondary: [
          { label: '현재가', value: '195,100원' },
          { label: '등락', value: '-2.94%', tone: 'down' },
        ],
      },
    ]);
  });

  it('등락률이 메트릭이면 색이 붙고 거래대금이 보조 열', () => {
    const [row] = liveToRankingRows([{ ...stock, changeRate: 29.99 }], 'changeRate');
    expect(row.metric).toBe('+29.99%');
    expect(row.metricTone).toBe('up');
    expect(row.secondary?.map((s) => s.label)).toEqual(['현재가', '거래대금']);
  });

  it('시가총액이 없으면 하이픈, 보합은 neutral', () => {
    const [row] = liveToRankingRows([{ ...stock, marketCap: null, changeRate: 0 }], 'marketCap');
    expect(row.metric).toBe('-');
    expect(row.secondary?.[1]).toEqual({ label: '등락', value: '0.00%', tone: 'neutral' });
  });

  it('거래량 메트릭은 천단위 콤마', () => {
    expect(liveToRankingRows([stock], 'volume')[0].metric).toBe('18,225,449');
  });
});
