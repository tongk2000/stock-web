import { describe, expect, it } from 'vitest';
import {
  INDICATOR_GROUPS,
  SUMMARY_CODES,
  buildGroups,
  formatTradedAt,
  indicatorRequest,
  pickSummary,
  toIndicatorQuote,
  type IndicatorQuote,
  type IndicatorSpec,
  type MarketIndicators,
} from '@/lib/market-indicators';

const ALL_SPECS = INDICATOR_GROUPS.flatMap((g) => g.specs);

function quote(code: string, group: IndicatorQuote['group'] = 'fx'): IndicatorQuote {
  return {
    code,
    name: code,
    value: 1,
    change: 0,
    changeRate: 0,
    marketStatus: '',
    tradedAt: '',
    unit: '',
    digits: 2,
    group,
  };
}

describe('INDICATOR_GROUPS', () => {
  it('코드는 겹치지 않는다', () => {
    const codes = ALL_SPECS.map((s) => s.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('요약 타일 코드는 모두 정의에 있다', () => {
    const codes = new Set(ALL_SPECS.map((s) => s.code));
    for (const code of SUMMARY_CODES) expect(codes.has(code)).toBe(true);
  });

  it('금리는 소수 3자리, 환율은 원 단위', () => {
    const bonds = INDICATOR_GROUPS.find((g) => g.key === 'bond')!.specs;
    expect(bonds.every((s) => s.digits === 3 && s.unit === '%')).toBe(true);
    const usd = ALL_SPECS.find((s) => s.code === 'FX_USDKRW')!;
    expect(usd).toMatchObject({ digits: 2, unit: '원' });
  });
});

describe('indicatorRequest', () => {
  it('환율·금리·원자재는 productDetail에 카테고리와 코드를 싣고 `=`를 인코딩한다', () => {
    const spec: IndicatorSpec = { code: 'KR10YT=RR', category: 'bond', label: '', unit: '%', digits: 3 };
    const req = indicatorRequest(spec);
    expect(req.path).toBe('/marketIndex/productDetail?category=bond&reutersCode=KR10YT%3DRR');
    expect(req.wrapped).toBe(true);
    expect(req.base).toContain('front-api');
  });

  it('해외 지수는 index basic 경로(감싸지 않은 응답)', () => {
    const spec: IndicatorSpec = { code: '.VIX', category: 'index', label: 'VIX', unit: '', digits: 2 };
    const req = indicatorRequest(spec);
    expect(req.path).toBe('/index/.VIX/basic');
    expect(req.wrapped).toBe(false);
    expect(req.base).toContain('api.stock.naver.com');
  });
});

describe('toIndicatorQuote', () => {
  const bond = ALL_SPECS.find((s) => s.code === 'KR10YT=RR')!;

  it('금리 응답을 읽고 정의의 이름·단위·자릿수·묶음을 붙인다', () => {
    const q = toIndicatorQuote(
      {
        name: '한국 국채 10년',
        closePrice: '3.9250',
        fluctuations: '-0.0300',
        fluctuationsRatio: '-0.76',
        marketStatus: 'OPEN',
        localTradedAt: '2026-12-04T13:52:12+09:00',
      },
      bond,
      'bond',
    );
    expect(q).toEqual({
      code: 'KR10YT=RR',
      name: '한국 국채 10년',
      value: 3.925,
      change: -0.03,
      changeRate: -0.76,
      marketStatus: 'OPEN',
      tradedAt: '2026-12-04T13:52:12+09:00',
      unit: '%',
      digits: 3,
      group: 'bond',
    });
  });

  it('정의의 짧은 이름이 Naver 이름보다 우선', () => {
    const spec = ALL_SPECS.find((s) => s.code === 'FX_JPYKRW')!;
    const q = toIndicatorQuote({ name: '일본 JPY', closePrice: '818.38', fluctuations: '-3.11' }, spec, 'fx');
    expect(q?.name).toBe('일본 엔(100엔)');
    expect(q?.value).toBe(818.38);
  });

  it('해외 지수는 compareToPreviousClosePrice를 등락 폭으로 쓴다', () => {
    const spec = ALL_SPECS.find((s) => s.code === '.N225')!;
    const q = toIndicatorQuote(
      { indexName: '니케이 225', closePrice: '60,564.29', compareToPreviousClosePrice: '-1,045.61', fluctuationsRatio: '-1.70' },
      spec,
      'world',
    );
    expect(q).toMatchObject({ name: '닛케이 225', value: 60564.29, change: -1045.61, changeRate: -1.7 });
  });

  it('값이 없으면 null', () => {
    expect(toIndicatorQuote(null, bond, 'bond')).toBeNull();
    expect(toIndicatorQuote({ closePrice: '' }, bond, 'bond')).toBeNull();
  });
});

describe('buildGroups', () => {
  it('받지 못한 지표는 빼고 정의 순서를 지킨다', () => {
    const quotes = ALL_SPECS.map((s) => quote(s.code));
    quotes[1] = null as unknown as IndicatorQuote; // 두 번째 환율 실패
    const groups = buildGroups(quotes);
    expect(groups.map((g) => g.key)).toEqual(INDICATOR_GROUPS.map((g) => g.key));
    expect(groups[0].items.map((q) => q.code)).toEqual(
      INDICATOR_GROUPS[0].specs.map((s) => s.code).filter((_, i) => i !== 1),
    );
  });

  it('지표가 하나도 없는 묶음은 뺀다', () => {
    const quotes: (IndicatorQuote | null)[] = ALL_SPECS.map(() => null);
    quotes[0] = quote('FX_USDKRW');
    expect(buildGroups(quotes).map((g) => g.key)).toEqual(['fx']);
    expect(buildGroups(ALL_SPECS.map(() => null))).toEqual([]);
  });
});

describe('pickSummary', () => {
  it('SUMMARY_CODES 순서로 고르고 없는 것은 건너뛴다', () => {
    const data: MarketIndicators = {
      groups: [
        { key: 'us', title: '', items: [quote('.VIX', 'us')] },
        { key: 'fx', title: '', items: [quote('FX_USDKRW'), quote('FX_EURKRW')] },
      ],
      fetchedAt: '',
    };
    expect(pickSummary(data).map((q) => q.code)).toEqual(['FX_USDKRW', '.VIX']);
  });

  it('데이터가 없으면 빈 배열', () => {
    expect(pickSummary(undefined)).toEqual([]);
    expect(pickSummary(null)).toEqual([]);
  });
});

describe('formatTradedAt', () => {
  it('현지 날짜·시각을 시간대 변환 없이 자른다', () => {
    expect(formatTradedAt('2026-12-04T13:52:12+09:00')).toBe('12.04 13:52');
    expect(formatTradedAt('2026-12-03T22:45:16-06:00')).toBe('12.03 22:45');
    expect(formatTradedAt('2026-12-03T17:15:01Z')).toBe('12.03 17:15');
  });

  it('형식이 아니면 빈 문자열', () => {
    expect(formatTradedAt('')).toBe('');
    expect(formatTradedAt('어제')).toBe('');
  });
});
