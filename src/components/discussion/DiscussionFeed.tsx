'use client';

/**
 * DiscussionFeed
 *
 * 토론 글 피드(무한 스크롤). 전체 토론 게시판, 홈의 토론 구역, 관심 종목 피드가 같이 씁니다.
 *
 * - `query`: 본문 검색어(URL 쿼리에서 전달). 바뀌면 처음부터 다시 읽는다
 * - `sort`: `latest`(최신순, 기본)·`popular`(좋아요 → 댓글 → 최신순)
 * - `codes`: 이 종목들의 글만. 빈 배열이면 조회하지 않고 `emptyMessage`를 보인다
 * - `limit`: 그 수만큼만 보이고 더 불러오지 않는다(홈의 미리보기)
 * - `reloadKey`: 값이 바뀌면 처음부터 다시 읽는다(글을 올린 직후)
 *
 * 최신순은 마지막 글의 `created_at`을 커서로, 인기순은 정렬 값이 겹치니 건너뛸 개수(offset)로 다음 쪽을 읽습니다.
 * 카드 클릭 시 토론글 상세 페이지(/discussions/[id])로 이동합니다.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { PAGE_SIZE } from '@/lib/constants';
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll';
import { Card, EmptyState } from '@/components/ui/card';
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
  reloadKey?: number;
  /** 글이 없을 때의 문구(기본은 검색어 유무에 따라 정한다) */
  emptyMessage?: string;
}

export default function DiscussionFeed({
  query = '',
  sort = 'latest',
  codes,
  limit,
  reloadKey = 0,
  emptyMessage,
}: Props) {
  const pageSize = limit ?? PAGE_SIZE.DEFAULT;
  // codes 배열은 매 렌더 새로 만들어질 수 있어 내용(문자열)으로 의존성을 건다
  const codesKey = codes ? codes.join(',') : null;

  const [posts, setPosts] = useState<PostCardData[]>([]);
  const [stockMap, setStockMap] = useState<Map<string, string>>(new Map());
  const [profileMap, setProfileMap] = useState<Map<string, PostCardProfile>>(new Map());
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // 한 페이지 조회. loaded = 이미 받은 글(최신순은 마지막 글의 시각을, 인기순은 개수를 쓴다)
  const fetchPage = useCallback(
    async (loaded: PostCardData[]) => {
      const filterCodes = codesKey === null ? null : codesKey.split(',').filter(Boolean);
      if (filterCodes && filterCodes.length === 0) {
        return { list: [] as PostCardData[], stocks: [], profiles: [] };
      }

      const supabase = createClient();
      let q = supabase.from('posts').select(POST_CARD_SELECT);
      if (filterCodes) q = q.in('stock_code', filterCodes);
      if (query) {
        // % _ \ 는 ILIKE 메타문자라 사용자 입력에 그대로 두면 안 됨
        const escaped = query.replace(/([\\%_])/g, '\\$1');
        q = q.ilike('content', `%${escaped}%`);
      }

      if (sort === 'popular') {
        q = q
          .order('like_count', { ascending: false })
          .order('comment_count', { ascending: false })
          .order('created_at', { ascending: false })
          .range(loaded.length, loaded.length + pageSize - 1);
      } else {
        const cursor = loaded[loaded.length - 1]?.created_at;
        if (cursor) q = q.lt('created_at', cursor);
        q = q.order('created_at', { ascending: false }).limit(pageSize);
      }

      const { data: postsData } = await q;
      const list = (postsData ?? []) as PostCardData[];
      const stockCodes = [...new Set(list.map((p) => p.stock_code))];
      const userIds = [...new Set(list.map((p) => p.user_id))];

      const [stocksRes, profilesRes] = await Promise.all([
        stockCodes.length
          ? supabase.from('stocks').select('code, name').in('code', stockCodes)
          : Promise.resolve({ data: [] as { code: string; name: string }[] }),
        userIds.length
          ? supabase.from('profiles').select('id, nickname, is_premium').in('id', userIds)
          : Promise.resolve({ data: [] as { id: string; nickname: string; is_premium: boolean }[] }),
      ]);

      return {
        list,
        stocks: stocksRes.data ?? [],
        profiles: profilesRes.data ?? [],
      };
    },
    [query, sort, codesKey, pageSize],
  );

  // 조건(검색어·정렬·종목·reloadKey)이 바뀌면 처음부터 다시 로드
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setPosts([]);
    setHasMore(true);
    (async () => {
      const { list, stocks, profiles } = await fetchPage([]);
      if (cancelled) return;
      setPosts(list);
      setStockMap(new Map(stocks.map((s) => [s.code, s.name])));
      setProfileMap(
        new Map(profiles.map((p) => [p.id, { nickname: p.nickname, is_premium: p.is_premium }])),
      );
      setHasMore(limit == null && list.length === pageSize);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchPage, limit, pageSize, reloadKey]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || loading || posts.length === 0) return;
    setLoadingMore(true);
    const { list, stocks, profiles } = await fetchPage(posts);
    setPosts((prev) => {
      // 경계에서 같은 글이 다시 올 수 있어 id로 dedup
      const seen = new Set(prev.map((p) => p.id));
      const next = list.filter((p) => !seen.has(p.id));
      return [...prev, ...next];
    });
    setStockMap((prev) => {
      const next = new Map(prev);
      stocks.forEach((s) => next.set(s.code, s.name));
      return next;
    });
    setProfileMap((prev) => {
      const next = new Map(prev);
      profiles.forEach((p) => next.set(p.id, { nickname: p.nickname, is_premium: p.is_premium }));
      return next;
    });
    setHasMore(list.length === pageSize);
    setLoadingMore(false);
  }, [loadingMore, hasMore, loading, posts, fetchPage, pageSize]);

  useInfiniteScroll(sentinelRef, loadMore, { enabled: hasMore });

  if (loading) {
    return <PostListSkeleton rows={limit ?? 4} />;
  }

  if (posts.length === 0) {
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
            stockName={stockMap.get(post.stock_code)}
            profile={profileMap.get(post.user_id)}
          />
        ))}
      </PostList>

      {hasMore && (
        <div ref={sentinelRef} className="flex justify-center py-4">
          {loadingMore && (
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground" />
          )}
        </div>
      )}
    </>
  );
}
