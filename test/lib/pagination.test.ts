import { describe, expect, it } from 'vitest';
import { paginationItems, parsePage, totalPagesOf } from '@/lib/pagination';

describe('totalPagesOf', () => {
  it('건수를 쪽 크기로 나눠 올림한다', () => {
    expect(totalPagesOf(100, 20)).toBe(5);
    expect(totalPagesOf(101, 20)).toBe(6);
    expect(totalPagesOf(1, 20)).toBe(1);
  });

  it('글이 없거나 값이 이상해도 1쪽', () => {
    expect(totalPagesOf(0, 20)).toBe(1);
    expect(totalPagesOf(null, 20)).toBe(1);
    expect(totalPagesOf(undefined, 20)).toBe(1);
    expect(totalPagesOf(-3, 20)).toBe(1);
    expect(totalPagesOf(50, 0)).toBe(1);
  });
});

describe('parsePage', () => {
  it('문자열·숫자를 1 이상의 정수로', () => {
    expect(parsePage('3')).toBe(3);
    expect(parsePage(2)).toBe(2);
    expect(parsePage('2.9')).toBe(2);
    expect(parsePage(2.9)).toBe(2);
  });

  it('없거나 숫자가 아니거나 1보다 작으면 1', () => {
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage(null)).toBe(1);
    expect(parsePage('')).toBe(1);
    expect(parsePage('abc')).toBe(1);
    expect(parsePage('0')).toBe(1);
    expect(parsePage('-4')).toBe(1);
  });

  it('전체 쪽 수를 주면 넘는 값은 마지막 쪽으로', () => {
    expect(parsePage('99', 5)).toBe(5);
    expect(parsePage('3', 5)).toBe(3);
    expect(parsePage('3', 0)).toBe(3);
  });
});

describe('paginationItems', () => {
  it('쪽이 적으면 전부 보인다', () => {
    expect(paginationItems(1, 1)).toEqual([1]);
    expect(paginationItems(1, 0)).toEqual([1]);
    expect(paginationItems(1, 4)).toEqual([1, 2, 3, 4]);
    expect(paginationItems(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(paginationItems(7, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(paginationItems(8, 8)).toEqual([1, 'gap', 7, 8]);
  });

  it('가운데에서는 양쪽을 줄인다', () => {
    expect(paginationItems(5, 20)).toEqual([1, 'gap', 4, 5, 6, 'gap', 20]);
    expect(paginationItems(10, 20, 2)).toEqual([1, 'gap', 8, 9, 10, 11, 12, 'gap', 20]);
  });

  it('처음과 끝에서는 한쪽만 줄인다', () => {
    expect(paginationItems(1, 20)).toEqual([1, 2, 'gap', 20]);
    expect(paginationItems(2, 20)).toEqual([1, 2, 3, 'gap', 20]);
    expect(paginationItems(20, 20)).toEqual([1, 'gap', 19, 20]);
    expect(paginationItems(19, 20)).toEqual([1, 'gap', 18, 19, 20]);
  });

  it('건너뛸 것이 한 쪽뿐이면 그 번호를 보인다', () => {
    expect(paginationItems(4, 20)).toEqual([1, 2, 3, 4, 5, 'gap', 20]);
    expect(paginationItems(17, 20)).toEqual([1, 'gap', 16, 17, 18, 19, 20]);
  });

  it('범위를 벗어난 쪽 번호는 끝으로 맞춘다', () => {
    expect(paginationItems(99, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(paginationItems(0, 20)).toEqual([1, 2, 'gap', 20]);
  });
});
