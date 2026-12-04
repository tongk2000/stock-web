/**
 * 토론 화면이 쓰는 순수 함수: 아바타(닉네임 첫 글자·색 고르기)와 종목별 글 수 집계.
 *
 * 프로필 사진이 없어 닉네임으로 아바타를 만든다. 같은 닉네임은 늘 같은 색이 나와야 하니
 * 무작위가 아니라 문자열 해시로 고른다.
 */

/** 닉네임이 없을 때의 표시 이름 */
export const UNKNOWN_AUTHOR = '알 수 없음';

/**
 * 아바타에 쓸 한 글자. 앞의 공백·기호를 건너뛴 첫 글자(영문은 대문자)이고,
 * 닉네임이 비었거나 글자가 없으면 `?`.
 */
export function avatarInitial(nickname: string | null | undefined): string {
  const first = Array.from((nickname ?? '').trim()).find((ch) => /[\p{L}\p{N}]/u.test(ch));
  return first ? first.toUpperCase() : '?';
}

/**
 * 문자열을 0 이상 `count` 미만의 정수로 바꾼다(같은 입력은 늘 같은 값).
 * 아바타 색 팔레트에서 하나를 고르는 데 쓴다.
 */
export function hashIndex(seed: string | null | undefined, count: number): number {
  if (count <= 0 || !seed) return 0;
  // FNV-1a로 섞은 뒤 한 번 더 흩는다. 단순한 곱셈 해시는 한글 닉네임이 몇 칸에 몰렸다
  let hash = 2166136261;
  for (const ch of seed) {
    hash ^= ch.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x45d9f3b) >>> 0;
  hash ^= hash >>> 16;
  return (hash >>> 0) % count;
}

/** 종목별 글 수 한 줄 */
export interface StockPostCount {
  code: string;
  count: number;
  /** 그 종목의 가장 최근 글 시각(ISO) */
  latestAt: string;
}

/**
 * 글 목록에서 종목별 글 수를 세어 많은 순으로 `limit`개를 돌려준다.
 * 글 수가 같으면 최근 글이 있는 종목이 먼저다.
 */
export function countPostsByStock(
  posts: { stock_code: string; created_at: string }[],
  limit: number,
): StockPostCount[] {
  const map = new Map<string, StockPostCount>();
  for (const p of posts) {
    if (!p.stock_code) continue;
    const cur = map.get(p.stock_code);
    if (!cur) {
      map.set(p.stock_code, { code: p.stock_code, count: 1, latestAt: p.created_at });
    } else {
      cur.count += 1;
      if (p.created_at > cur.latestAt) cur.latestAt = p.created_at;
    }
  }
  return [...map.values()]
    .sort((a, b) => b.count - a.count || (a.latestAt < b.latestAt ? 1 : a.latestAt > b.latestAt ? -1 : 0))
    .slice(0, Math.max(0, limit));
}

// ── 토론 게시판의 주소 쿼리 ───────────────────────────────────────

export type BoardSort = 'latest' | 'popular';
export type BoardScope = 'all' | 'favorites';

/** 토론 게시판(/discussions)이 주소에 담는 상태 */
export interface BoardParams {
  /** 본문 검색어 */
  q: string;
  sort: BoardSort;
  scope: BoardScope;
  page: number;
}

export const DEFAULT_BOARD_PARAMS: BoardParams = { q: '', sort: 'latest', scope: 'all', page: 1 };

/** 주소 쿼리를 게시판 상태로. 모르는 값은 기본값으로 돌린다 */
export function parseBoardParams(raw: {
  q?: string;
  sort?: string;
  scope?: string;
  page?: string;
}): BoardParams {
  const page = Number.parseInt(raw.page ?? '', 10);
  return {
    q: (raw.q ?? '').trim(),
    sort: raw.sort === 'popular' ? 'popular' : 'latest',
    scope: raw.scope === 'favorites' ? 'favorites' : 'all',
    page: Number.isFinite(page) && page >= 1 ? page : 1,
  };
}

/**
 * 게시판 상태를 주소로. 기본값(최신·전체·1쪽·검색어 없음)은 쿼리에 넣지 않아
 * 처음 상태의 주소가 `/discussions` 그대로다.
 */
export function boardHref(params: Partial<BoardParams>): string {
  const p = { ...DEFAULT_BOARD_PARAMS, ...params };
  const query = new URLSearchParams();
  if (p.q) query.set('q', p.q);
  if (p.sort !== 'latest') query.set('sort', p.sort);
  if (p.scope !== 'all') query.set('scope', p.scope);
  if (p.page > 1) query.set('page', String(p.page));
  const qs = query.toString();
  return qs ? `/discussions?${qs}` : '/discussions';
}
