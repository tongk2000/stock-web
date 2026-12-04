'use client';

/**
 * DiscussionFeed
 *
 * 토론 글 피드. 전체 토론 게시판과 홈의 토론 구역이 같이 씁니다.
 *
 * - `query`: 본문 검색어(URL 쿼리에서 전달)
 * - `sort`: `latest`(최신순, 기본)·`popular`(좋아요 → 댓글 → 최신순)
 * - `codes`: 이 종목들의 글만. 빈 배열이면 조회하지 않고 `emptyMessage`를 보인다
 * - `limit`: 그 수만큼만 보이고 쪽을 나누지 않는다(홈의 미리보기)
 * - `page`·`hrefForPage`: 쪽 번호와 쪽 주소 만드는 법. 주면 목록 아래에 쪽 번호 줄을 단다
 *   (한 쪽에 `PAGE_SIZE.DEFAULT`개. 전체 건수를 같이 읽는다)
 * - `reloadKey`: 값이 바뀌면 다시 읽는다(글을 올린 직후)
 *
 * 2026-12-04까지는 무한 스크롤이었다. 쪽 나누기로 바꾼 뒤로는 주소에 쪽 번호가 남아
 * 읽던 자리로 돌아오거나 링크로 나눌 수 있고, 목록 아래 꼬리말까지 닿는다.
 * 카드 클릭 시 토론글 상세 페이지(/discussions/[id])로 이동합니다.
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { PAGE_SIZE } from '@/lib/constants';
import { totalPagesOf } from '@/lib/pagination';
import { Card, EmptyState } from '@/components/ui/card';
import { Pagination } from '@/components/ui/pagination';
import PostCard, {
  POST_CARD_SELECT,
  PostList,
  PostListSkeleton,
  type PostCardData,
  type PostCardProfile,
} from './PostCard';

export type FeedSort = 'latest' | 'popular';

interface Props {
  query?: string;
  sort?: FeedSort;
  codes?: string[];
  limit?: number;
  page?: number;
  hrefForPage?: (page: number) => string;
  reloadKey?: number;
  /** 글이 없을 때의 문구(기본은 검색어 유무에 따라 정한다) */
  emptyMessage?: string;
}

type Loaded = {
  /** 이 결과를 읽은 조건. 지금 조건과 다르면 아직 앞선 결과다(로딩 중) */
  key: string;
  posts: PostCardData[];
  total: number;
  stocks: Map<string, string>;
  profiles: Map<string, PostCardProfile>;
};

export default function DiscussionFeed({
  query = '',
  sort = 'latest',
  codes,
  limit,
  page = 1,
  hrefForPage,
  reloadKey = 0,
  emptyMessage,
}: Props) {
  const pageSize = limit ?? PAGE_SIZE.DEFAULT;
  // codes 배열은 매 렌더 새로 만들어질 수 있어 내용(문자열)으로 의존성을 건다
  const codesKey = codes ? codes.join(',') : null;
  const requestKey = JSON.stringify([query, sort, codesKey, limit ?? null, page, reloadKey]);

  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const filterCodes = codesKey === null ? null : codesKey.split(',').filter(Boolean);
      const empty = { key: requestKey, posts: [], total: 0, stocks: new Map(), profiles: new Map() };
      if (filterCodes && filterCodes.length === 0) {
        setLoaded(empty);
        return;
      }

      const supabase = createClient();
      // 쪽을 나눌 때만 전체 건수를 센다(쪽 번호 줄에 쓴다)
      let q = supabase.from('posts').select(POST_CARD_SELECT, limit == null ? { count: 'exact' } : undefined);
      if (filterCodes) q = q.in('stock_code', filterCodes);
      if (query) {
        // % _ \ 는 ILIKE 메타문자라 사용자 입력에 그대로 두면 안 됨
        const escaped = query.replace(/([\\%_])/g, '\\$1');
        q = q.ilike('content', `%${escaped}%`);
      }
      if (sort === 'popular') {
        q = q.order('like_count', { ascending: false }).order('comment_count', { ascending: false });
      }
      q = q.order('created_at', { ascending: false });

      const from = limit == null ? (page - 1) * pageSize : 0;
      const { data: postsData, count } = await q.range(from, from + pageSize - 1);
      if (cancelled) return;

      const posts = (postsData ?? []) as PostCardData[];
      const stockCodes = [...new Set(posts.map((p) => p.stock_code))];
      const userIds = [...new Set(posts.map((p) => p.user_id))];

      const [stocksRes, profilesRes] = await Promise.all([
        stockCodes.length
          ? supabase.from('stocks').select('code, name').in('code', stockCodes)
          : Promise.resolve({ data: [] as { code: string; name: string }[] }),
        userIds.length
          ? supabase.from('profiles').select('id, nickname, is_premium').in('id', userIds)
          : Promise.resolve({ data: [] as { id: string; nickname: string; is_premium: boolean }[] }),
      ]);
      if (cancelled) return;

      setLoaded({
        key: requestKey,
        posts,
        total: count ?? posts.length,
        stocks: new Map((stocksRes.data ?? []).map((s) => [s.code, s.name])),
        profiles: new Map(
          (profilesRes.data ?? []).map((p) => [p.id, { nickname: p.nickname, is_premium: p.is_premium }]),
        ),
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [requestKey, query, sort, codesKey, limit, page, pageSize]);

  // 조건이 바뀌면 새 결과가 올 때까지 자리표시자를 보인다
  if (!loaded || loaded.key !== requestKey) {
    return <PostListSkeleton rows={limit ?? 6} />;
  }

  const { posts, total, stocks, profiles } = loaded;
  const totalPages = totalPagesOf(total, pageSize);

  if (posts.length === 0) {
    // 글은 있는데 없는 쪽 번호로 들어온 경우(주소를 고쳤거나 글이 지워졌다)
    if (page > 1 && hrefForPage) {
      return (
        <Card>
          <EmptyState className="flex-col gap-2">
            <span>이 쪽에는 글이 없습니다.</span>
            <Link href={hrefForPage(1)} className="font-medium text-primary hover:underline">
              첫 쪽으로
            </Link>
          </EmptyState>
        </Card>
      );
    }
    return (
      <Card>
        <EmptyState>
          {emptyMessage ??
            (query ? `"${query}"에 해당하는 게시글이 없습니다.` : '아직 게시글이 없습니다.')}
        </EmptyState>
      </Card>
    );
  }

  return (
    <>
      <PostList>
        {posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            stockName={stocks.get(post.stock_code)}
            profile={profiles.get(post.user_id)}
          />
        ))}
      </PostList>

      {limit == null && hrefForPage && (
        <Pagination page={page} totalPages={totalPages} hrefFor={hrefForPage} className="mt-4" />
      )}
    </>
  );
}
