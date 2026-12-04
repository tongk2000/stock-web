/**
 * 쪽 나누기(페이지네이션)에 쓰는 순수 함수: 전체 쪽 수, 쪽 번호 다듬기, 쪽 번호 줄에 보일 항목.
 * 화면 부품은 `components/ui/pagination.tsx`.
 */

/** 쪽 번호 줄의 한 칸: 쪽 번호이거나, 건너뛴 구간을 뜻하는 `'gap'` */
export type PaginationItem = number | 'gap';

/** 전체 건수와 쪽 크기로 전체 쪽 수를 구한다. 글이 없어도 1쪽이다 */
export function totalPagesOf(count: number | null | undefined, pageSize: number): number {
  if (!count || count <= 0 || pageSize <= 0) return 1;
  return Math.ceil(count / pageSize);
}

/**
 * 주소에서 온 쪽 번호(`"3"`, `undefined`, `"abc"`)를 1 이상의 정수로 다듬는다.
 * `totalPages`를 주면 그보다 큰 값은 마지막 쪽으로 낮춘다.
 */
export function parsePage(raw: string | number | null | undefined, totalPages?: number): number {
  const n = typeof raw === 'number' ? raw : Number.parseInt(raw ?? '', 10);
  const page = Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
  return totalPages ? Math.min(page, Math.max(1, totalPages)) : page;
}

/**
 * 쪽 번호 줄에 보일 칸들. 첫 쪽과 마지막 쪽, 지금 쪽과 그 양옆 `siblings`개를 보이고
 * 건너뛴 구간은 `'gap'` 하나로 줄인다. 건너뛸 것이 한 쪽뿐이면 줄이지 않고 그 번호를 보이고,
 * 전체 쪽이 적으면(양옆 1개 기준 7쪽 이하) 줄이지 않고 전부 보인다.
 *
 * @example paginationItems(5, 20)  // [1, 'gap', 4, 5, 6, 'gap', 20]
 * @example paginationItems(1, 4)   // [1, 2, 3, 4]
 */
export function paginationItems(page: number, totalPages: number, siblings = 1): PaginationItem[] {
  if (totalPages <= 1) return [1];
  // 줄여도 칸 수가 줄지 않을 만큼 적으면 전부 보인다(1, 양옆, 지금 쪽, 건너뜀 둘, 끝)
  if (totalPages <= siblings * 2 + 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const current = Math.min(Math.max(1, page), totalPages);
  const from = Math.max(2, current - siblings);
  const to = Math.min(totalPages - 1, current + siblings);

  const items: PaginationItem[] = [1];
  if (from === 3) items.push(2);
  else if (from > 3) items.push('gap');
  for (let p = from; p <= to; p += 1) items.push(p);
  if (to === totalPages - 2) items.push(totalPages - 1);
  else if (to < totalPages - 2) items.push('gap');
  items.push(totalPages);
  return items;
}
