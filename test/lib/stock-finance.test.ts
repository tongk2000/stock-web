import { describe, expect, it } from 'vitest';
import { parseFinance, parseResearch, researchUrl } from '@/lib/stock-finance';

const sample = {
  financeInfo: {
    trTitleList: [
      { isConsensus: 'N', title: '2025.12.', key: '202512' },
      { isConsensus: 'Y', title: '2026.12.', key: '202612' },
    ],
    rowList: [
      {
        title: '매출액',
        columns: {
          '202612': { value: '7,204,827', cx: null },
          '202512': { value: '3,336,059', cx: null },
        },
      },
      {
        title: '영업이익',
        columns: {
          '202512': { value: '-341', cx: 'minus' },
          '202612': { value: '-', cx: null },
        },
      },
      { title: 'PER', columns: { '202512': { value: '18.52', cx: null } } },
      { title: '새항목', columns: { '202512': { value: '1', cx: null } } },
    ],
  },
};

describe('parseFinance', () => {
  it('기간을 라벨·추정 여부로 정리한다(끝의 마침표 제거)', () => {
    const { periods } = parseFinance(sample);
    expect(periods).toEqual([
      { key: '202512', label: '2025.12', isEstimate: false },
      { key: '202612', label: '2026.12', isEstimate: true },
    ]);
  });

  it('값은 기간 순서대로 콤마를 지운 숫자로, 열이 뒤섞여 와도 키로 맞춘다', () => {
    const { rows } = parseFinance(sample);
    expect(rows[0]).toEqual({ title: '매출액', unit: '억원', values: [3336059, 7204827] });
  });

  it('"-"와 빠진 열은 null, 음수는 음수로 읽는다', () => {
    const { rows } = parseFinance(sample);
    expect(rows[1].values).toEqual([-341, null]);
    expect(rows[2]).toEqual({ title: 'PER', unit: '배', values: [18.52, null] });
  });

  it('모르는 항목은 단위를 빈 문자열로 둔다', () => {
    expect(parseFinance(sample).rows[3].unit).toBe('');
  });

  it('financeInfo가 null이거나 응답이 없으면 빈 결과', () => {
    expect(parseFinance({ financeInfo: null })).toEqual({ periods: [], rows: [] });
    expect(parseFinance(null)).toEqual({ periods: [], rows: [] });
    expect(parseFinance(undefined)).toEqual({ periods: [], rows: [] });
  });

  it('rowList가 없으면 기간만 있고 줄은 빈 배열', () => {
    const r = parseFinance({ financeInfo: { trTitleList: [{ isConsensus: 'N', title: '2025.12.', key: '202512' }] } });
    expect(r.periods).toHaveLength(1);
    expect(r.rows).toEqual([]);
  });
});

describe('parseResearch', () => {
  it('목록을 화면용으로 바꾸고 HTML 엔티티를 푼다', () => {
    const list = parseResearch([
      {
        researchId: 97570,
        title: 'STRESS &amp; TEST',
        brokerName: 'iM증권',
        writeDate: '2026-11-04',
        readCount: '94,004',
        previewContent: '목표주가 37만원 &quot;Buy&quot;',
      },
    ]);
    expect(list).toEqual([
      {
        id: 97570,
        title: 'STRESS & TEST',
        broker: 'iM증권',
        date: '2026-11-04',
        preview: '목표주가 37만원 "Buy"',
        readCount: 94004,
      },
    ]);
  });

  it('필드가 빠져도 깨지지 않고, id·제목이 없는 줄은 버린다', () => {
    const list = parseResearch([{ researchId: 1, title: 'a' }, { title: 'id 없음' }, { researchId: 2 }]);
    expect(list).toEqual([{ id: 1, title: 'a', broker: '', date: '', preview: '', readCount: 0 }]);
  });

  it('빈 배열·배열이 아닌 값은 빈 배열', () => {
    expect(parseResearch([])).toEqual([]);
    expect(parseResearch(null)).toEqual([]);
  });
});

describe('researchUrl', () => {
  it('네이버 모바일 증권 리서치 상세 주소', () => {
    expect(researchUrl(97570)).toBe('https://m.stock.naver.com/research/company/97570');
  });
});
