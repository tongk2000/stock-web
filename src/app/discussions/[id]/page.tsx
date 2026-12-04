/**
 * 토론 게시글 상세 페이지 (서버 컴포넌트)
 *
 * URL: /discussions/[id]
 *
 * SEO 인덱싱용 영속 링크. 좋아요·댓글이 많이 붙은 글만 색인되도록
 * generateMetadata에서 engagement 임계값(ENGAGEMENT_THRESHOLD) 미만이면
 * noindex를 반환합니다. 댓글은 기존 클라이언트 컴포넌트를 재사용해 상호작용을 유지합니다.
 *
 * 틀은 `PageShell`: 빵부스러기(토론 › 종목명) → 종목 맥락 카드(`PostStockContext`: 현재가·등락,
 * 종목 토론방으로) → 글 본문 `Card`(아바타·작성자 줄, 본문, 아래 줄에 `PostLikeButtons`)
 * → 댓글(`SectionHeader` + `Card` 안의 `CommentSection`).
 */

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { firstOrNull } from '@/lib/supabase/normalize';
import CommentSection from '@/components/discussion/CommentSection';
import PostLikeButtons from '@/components/discussion/PostLikeButtons';
import PostStockContext from '@/components/discussion/PostStockContext';
import { Avatar, ProBadge } from '@/components/discussion/parts';
import { UNKNOWN_AUTHOR } from '@/lib/discussion';
import { formatRelativeTime } from '@/lib/format';
import { PageShell } from '@/components/layout/PageShell';
import { Card, SectionHeader } from '@/components/ui/card';
import { ENGAGEMENT_THRESHOLD } from '@/lib/constants';

interface Props {
  params: Promise<{ id: string }>;
}

type PostRow = {
  id: string;
  content: string;
  created_at: string;
  like_count: number;
  dislike_count: number;
  comment_count: number;
  stock_code: string;
  user_id: string;
  profiles:
    | { nickname: string; is_premium: boolean }
    | { nickname: string; is_premium: boolean }[]
    | null;
};

async function fetchPostWithStock(id: string) {
  const supabase = await createClient();
  const { data: post } = await supabase
    .from('posts')
    .select(
      'id, content, created_at, like_count, dislike_count, comment_count, stock_code, user_id, ' +
        'profiles!posts_user_id_fkey(nickname, is_premium)',
    )
    .eq('id', id)
    .maybeSingle();

  if (!post) return null;
  const row = post as unknown as PostRow;

  const { data: stock } = await supabase
    .from('stocks')
    .select('name, market')
    .eq('code', row.stock_code)
    .maybeSingle();

  return { post: row, stock: (stock as { name: string; market: string } | null) ?? null };
}

function isIndexable(post: PostRow) {
  return post.like_count >= ENGAGEMENT_THRESHOLD || post.comment_count >= ENGAGEMENT_THRESHOLD;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const result = await fetchPostWithStock(id);
  if (!result) {
    return { title: '게시글을 찾을 수 없음', robots: { index: false, follow: false } };
  }
  const { post, stock } = result;
  const profile = firstOrNull(post.profiles);
  const preview = post.content.slice(0, 140).replace(/\s+/g, ' ');
  const stockLabel = stock?.name ?? post.stock_code;
  const nickname = profile?.nickname ?? '';

  return {
    title: `${stockLabel} 토론 — ${nickname}`,
    description: preview,
    alternates: { canonical: `/discussions/${post.id}` },
    robots: isIndexable(post)
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      type: 'article',
      title: `${stockLabel} 토론 — ${nickname}`,
      description: preview,
      publishedTime: post.created_at,
    },
  };
}

export default async function PostDetailPage({ params }: Props) {
  const { id } = await params;
  const result = await fetchPostWithStock(id);
  if (!result) notFound();
  const { post, stock } = result;
  const profile = firstOrNull(post.profiles);

  const stockName = stock?.name ?? post.stock_code;
  const nickname = profile?.nickname ?? UNKNOWN_AUTHOR;

  return (
    <PageShell>
      {/* 빵부스러기: 토론 › 종목명 */}
      <nav aria-label="경로" className="mb-3 flex min-w-0 items-center gap-1 text-sm text-muted-foreground">
        <Link href="/discussions" className="shrink-0 transition-colors hover:text-foreground">
          토론
        </Link>
        <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden />
        <Link href={`/stocks/${post.stock_code}`} className="truncate transition-colors hover:text-foreground">
          {stockName}
        </Link>
      </nav>

      {/* 어느 종목 이야기인지: 종목명·시세, 종목 토론방으로 */}
      <PostStockContext code={post.stock_code} name={stock?.name} market={stock?.market} className="mb-3" />

      <article>
        <Card>
          <div className="p-4 sm:p-5">
            {/* 작성자: 큰 아바타 + 닉네임(h1)·PRO, 아래 줄에 시각 */}
            <header className="flex items-center gap-3">
              <Avatar nickname={profile?.nickname} size="lg" />
              <div className="min-w-0">
                <div className="flex min-w-0 items-center gap-1.5">
                  <h1 className="truncate text-[15px] font-semibold text-foreground">{nickname}</h1>
                  {profile?.is_premium && <ProBadge />}
                </div>
                <time className="text-xs text-muted-foreground" dateTime={post.created_at}>
                  {formatRelativeTime(post.created_at)}
                </time>
              </div>
            </header>

            <p className="mt-4 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-foreground">
              {post.content}
            </p>
          </div>

          {/* 반응: 좋아요·싫어요·댓글 수 */}
          <div className="border-t border-border/70 px-4 py-3 sm:px-5">
            <PostLikeButtons
              postId={post.id}
              authorId={post.user_id}
              initialLikes={post.like_count}
              initialDislikes={post.dislike_count}
              initialComments={post.comment_count}
            />
          </div>
        </Card>
      </article>

      <section className="mt-8">
        <SectionHeader
          title={
            <>
              댓글
              <span className="ml-1.5 text-sm font-medium tabular-nums text-muted-foreground">
                {post.comment_count}
              </span>
            </>
          }
        />
        <Card className="p-4">
          <CommentSection postId={post.id} />
        </Card>
      </section>
    </PageShell>
  );
}
