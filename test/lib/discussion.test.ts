import { describe, expect, it } from 'vitest';
import { avatarInitial, countPostsByStock, hashIndex } from '@/lib/discussion';

describe('avatarInitial', () => {
  it('첫 글자를 돌려준다(영문은 대문자)', () => {
    expect(avatarInitial('냥냥타이거')).toBe('냥');
    expect(avatarInitial('tiger')).toBe('T');
    expect(avatarInitial('7ma4g4c')).toBe('7');
  });

  it('앞의 공백·기호를 건너뛴다', () => {
    expect(avatarInitial('  _개미')).toBe('개');
    expect(avatarInitial('★별')).toBe('별');
  });

  it('글자가 없으면 물음표', () => {
    expect(avatarInitial('')).toBe('?');
    expect(avatarInitial('  ')).toBe('?');
    expect(avatarInitial('!!!')).toBe('?');
    expect(avatarInitial(null)).toBe('?');
    expect(avatarInitial(undefined)).toBe('?');
  });

  it('이모지 같은 서로게이트 쌍을 반으로 자르지 않는다', () => {
    expect(avatarInitial('😀가')).toBe('가');
  });
});

describe('hashIndex', () => {
  it('같은 입력은 늘 같은 값이고 범위 안이다', () => {
    const a = hashIndex('냥냥타이거', 8);
    expect(hashIndex('냥냥타이거', 8)).toBe(a);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(8);
  });

  it('닉네임이 다르면 대체로 다른 값으로 흩어진다', () => {
    const names = ['냥냥타이거', '태켠브이', '개미1', '개미2', 'tiger', '주식왕', '단타장인', '존버'];
    expect(new Set(names.map((n) => hashIndex(n, 8))).size).toBeGreaterThan(3);
  });

  it('빈 값은 0, 개수가 0 이하여도 0', () => {
    expect(hashIndex('', 8)).toBe(0);
    expect(hashIndex(null, 8)).toBe(0);
    expect(hashIndex('abc', 0)).toBe(0);
  });
});

describe('countPostsByStock', () => {
  const posts = [
    { stock_code: '005930', created_at: '2026-12-04T10:00:00Z' },
    { stock_code: '263750', created_at: '2026-12-04T09:00:00Z' },
    { stock_code: '005930', created_at: '2026-12-03T10:00:00Z' },
    { stock_code: '263750', created_at: '2026-12-04T11:00:00Z' },
    { stock_code: '000660', created_at: '2026-12-04T12:00:00Z' },
  ];

  it('글이 많은 종목부터, 같으면 최근 글이 있는 종목부터', () => {
    expect(countPostsByStock(posts, 5)).toEqual([
      { code: '263750', count: 2, latestAt: '2026-12-04T11:00:00Z' },
      { code: '005930', count: 2, latestAt: '2026-12-04T10:00:00Z' },
      { code: '000660', count: 1, latestAt: '2026-12-04T12:00:00Z' },
    ]);
  });

  it('상한만큼만 돌려준다', () => {
    expect(countPostsByStock(posts, 1)).toHaveLength(1);
    expect(countPostsByStock(posts, 0)).toEqual([]);
  });

  it('빈 목록과 종목코드 없는 글', () => {
    expect(countPostsByStock([], 5)).toEqual([]);
    expect(countPostsByStock([{ stock_code: '', created_at: '2026-12-04T10:00:00Z' }], 5)).toEqual([]);
  });
});
