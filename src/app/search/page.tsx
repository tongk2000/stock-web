/**
 * 통합 검색 페이지 (서버 컴포넌트)
 *
 * `?q=...` 쿼리 파라미터로 종목과 토론글을 동시에 검색합니다.
 *
 *   - 종목: stocks 테이블의 name / code 를 ILIKE 로 조회 (최대 LIMITS.SEARCH_STOCKS)
 *   - 토론글: posts 테이블의 content 를 ILIKE 로 조회 (최대 LIMITS.SEARCH_POSTS, 최신순)
 *
 * 토론글이 상한에 도달하면 `/discussions?q=...`로 넘겨 무한 스크롤을 이용합니다.
 *
 * 틀은 `PageShell` + `PageHeader`. 종목은 카드 한 장 안의 행 목록, 토론글은 `PostList` + `PostCard`.
 */

import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { LIMITS } from '@/lib/constants';
import SearchForm from '@/components/search/SearchForm';
import PostCard, { PostList } from '@/components/discussion/PostCard';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { Card, EmptyState, SectionHeader } from '@/components/ui/card';

export const metadata = { title: '검색' };

type StockRow = { code: string; name: string; market: 'KOSPI' | 'KOSDAQ' };
type PostRow = {
  id: string;
  content: string;
  created_at: string;
  like_count: number;
  stock_code: string;
  user_id: string;
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? '';

  if (!query) {
    return (
      <PageShell>
        <PageHeader title="검색" />
        <SearchForm defaultValue="" />
        <Card>
          <EmptyState>종목명, 종목코드, 또는 토론글 내용을 검색해보세요.</EmptyState>
        </Card>
      </PageShell>
    );
  }

  const supabase = await createClient();
  const escaped = query.replace(/([\\%_])/g, '\\$1');

  const [stocksRes, postsRes] = await Promise.all([
    supabase
      .from('stocks')
      .select('code, name, market')
      .or(`name.ilike.%${escaped}%,code.ilike.%${escaped}%`)
      .limit(LIMITS.SEARCH_STOCKS),
    supabase
      .from('posts')
      .select('id, content, created_at, like_count, stock_code, user_id')
      .ilike('content', `%${escaped}%`)
      .order('created_at', { ascending: false })
      .limit(LIMITS.SEARCH_POSTS),
  ]);

  const stocks = (stocksRes.data ?? []) as StockRow[];
  const posts = (postsRes.data ?? []) as PostRow[];

  const stockCodes = [...new Set(posts.map((p) => p.stock_code))];
  const userIds = [...new Set(posts.map((p) => p.user_id))];

  const [stockNameRes, profilesRes] = await Promise.all([
    stockCodes.length
      ? supabase.from('stocks').select('code, name').in('code', stockCodes)
      : Promise.resolve({ data: [] as { code: string; name: string }[] }),
    userIds.length
      ? supabase.from('profiles').select('id, nickname, is_premium').in('id', userIds)
      : Promise.resolve({ data: [] as { id: string; nickname: string; is_premium: boolean }[] }),
  ]);

  const stockNameMap = new Map((stockNameRes.data ?? []).map((s) => [s.code, s.name]));
  const profileMap = new Map(
    (profilesRes.data ?? []).map((p) => [
      p.id,
      { nickname: p.nickname, is_premium: p.is_premium },
    ]),
  );

  const hasMorePosts = posts.length === LIMITS.SEARCH_POSTS;

  return (
    <PageShell className="space-y-8">
      <div>
        <PageHeader title="검색" description={<>&quot;{query}&quot; 결과</>} />
        <SearchForm defaultValue={query} />
      </div>

      <section>
        <SectionHeader
          title={
            <>
              종목
              {stocks.length > 0 && (
                <span className="ml-2 text-sm font-normal tabular-nums text-muted-foreground">
                  {stocks.length}
                </span>
              )}
            </>
          }
        />
        {stocks.length === 0 ? (
          <Card>
            <EmptyState>일치하는 종목이 없습니다.</EmptyState>
          </Card>
        ) : (
          <Card className="divide-y divide-border/70 overflow-hidden">
            {stocks.map((s) => (
              <Link
                key={s.code}
                href={`/stocks/${s.code}`}
                className="flex items-center gap-2 px-4 py-3 transition-colors hover:bg-accent/60"
              >
                <span className="truncate text-sm font-medium text-foreground">{s.name}</span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{s.code}</span>
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                  {s.market === 'KOSPI' ? '코스피' : '코스닥'}
                </span>
              </Link>
            ))}
          </Card>
        )}
      </section>

      <section>
        <SectionHeader
          title={
            <>
              토론글
              {posts.length > 0 && (
                <span className="ml-2 text-sm font-normal tabular-nums text-muted-foreground">
                  {posts.length}
                  {hasMorePosts ? '+' : ''}
                </span>
              )}
            </>
          }
        />
        {posts.length === 0 ? (
          <Card>
            <EmptyState>일치하는 게시글이 없습니다.</EmptyState>
          </Card>
        ) : (
          <PostList>
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                stockName={stockNameMap.get(post.stock_code)}
                profile={profileMap.get(post.user_id)}
              />
            ))}
            {hasMorePosts && (
              <Link
                href={`/discussions?q=${encodeURIComponent(query)}`}
                className="block px-4 py-3 text-center text-sm text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
              >
                더 많은 토론글 보기 →
              </Link>
            )}
          </PostList>
        )}
      </section>
    </PageShell>
  );
}
