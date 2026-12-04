import { describe, expect, it } from 'vitest';
import { addRecentStock, parseRecentStocks, rankStockSuggestions } from '@/lib/recent-stocks';

const A = { code: '005930', name: '삼성전자' };
const B = { code: '000660', name: 'SK하이닉스' };
const C = { code: '035720', name: '카카오' };

describe('addRecentStock', () => {
  it('새 종목을 맨 앞에 넣는다', () => {
    expect(addRecentStock([A], B, 8)).toEqual([B, A]);
    expect(addRecentStock([], A, 8)).toEqual([A]);
  });

  it('이미 있으면 앞으로 옮기고 이름은 새 값으로', () => {
    expect(addRecentStock([A, B, C], { code: '035720', name: '카카오(새 이름)' }, 8)).toEqual([
      { code: '035720', name: '카카오(새 이름)' },
      A,
      B,
    ]);
  });

  it('상한을 넘으면 오래된 것을 버린다', () => {
    expect(addRecentStock([A, B], C, 2)).toEqual([C, A]);
    expect(addRecentStock([A, B], C, 0)).toEqual([]);
  });

  it('원래 배열을 고치지 않는다', () => {
    const list = [A, B];
    addRecentStock(list, C, 8);
    expect(list).toEqual([A, B]);
  });
});

describe('parseRecentStocks', () => {
  it('저장된 JSON을 목록으로', () => {
    expect(parseRecentStocks(JSON.stringify([A, B]))).toEqual([A, B]);
  });

  it('모양이 다른 항목만 버리고 남는 필드는 뗀다', () => {
    expect(
      parseRecentStocks(JSON.stringify([A, { code: 1, name: 'x' }, null, 'str', { ...B, extra: true }])),
    ).toEqual([A, B]);
  });

  it('없거나 깨졌거나 배열이 아니면 빈 배열', () => {
    expect(parseRecentStocks(null)).toEqual([]);
    expect(parseRecentStocks('')).toEqual([]);
    expect(parseRecentStocks('{not json')).toEqual([]);
    expect(parseRecentStocks('{"code":"005930"}')).toEqual([]);
  });
});

describe('rankStockSuggestions', () => {
  const stocks = [
    { code: '006400', name: '삼성SDI' },
    { code: '0115H0', name: '삼성스팩13호' },
    { code: '005930', name: '삼성전자' },
    { code: '005935', name: '삼성전자우' },
    { code: '207940', name: '삼성바이오로직스' },
    { code: '000810', name: '삼성화재' },
    { code: '123456', name: '뉴삼성' },
  ];

  it('같은 이름 → 앞에서 맞는 이름 → 가운데 맞는 이름 순', () => {
    const out = rankStockSuggestions('삼성전자', stocks, 8).map((s) => s.name);
    expect(out).toEqual(['삼성전자', '삼성전자우']);
    expect(rankStockSuggestions('삼성', stocks, 8).at(-1)?.name).toBe('뉴삼성');
  });

  it('같은 묶음에서는 짧은 이름이 먼저', () => {
    expect(rankStockSuggestions('삼성', stocks, 3).map((s) => s.name)).toEqual(['삼성전자', '삼성화재', '삼성전자우']);
  });

  it('코드 앞부분으로도 찾고 대소문자를 가리지 않는다', () => {
    expect(rankStockSuggestions('0115h', stocks, 8)[0].code).toBe('0115H0');
    expect(rankStockSuggestions('sdi', stocks, 8)[0].name).toBe('삼성SDI');
  });

  it('맞지 않는 후보는 버린다', () => {
    expect(rankStockSuggestions('카카오', stocks, 8)).toEqual([]);
  });

  it('코드가 겹치면 하나만, 빈 검색어·상한 0은 빈 배열', () => {
    expect(rankStockSuggestions('삼성전자', [...stocks, { code: '005930', name: '삼성전자' }], 8)).toHaveLength(2);
    expect(rankStockSuggestions('  ', stocks, 8)).toEqual([]);
    expect(rankStockSuggestions('삼성', stocks, 0)).toEqual([]);
  });
});
