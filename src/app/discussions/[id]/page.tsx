/**
 * 토론 게시글 상세 페이지 (서버 컴포넌트)
 *
 * URL: /discussions/[id]
 *
 * SEO 인덱싱용 영속 링크. 좋아요·댓글이 많이 붙은 글만 색인되도록
 * generateMetadata에서 engagement 임계값(ENGAGEMENT_THRESHOLD) 미만이면
 * noindex를 반환합니다. 댓글은 기존 클라이언트 컴포넌트를 재사용해 상호작용을 유지합니다.
 *
 * 틀은 `PageShell`: 본문 `Card`, 그 아래 `PostLikeButtons`, 댓글은 `SectionHeader` + `Card`.
 */

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { firstOrNull } from '@/lib/supabase/normalize';
import CommentSection from '@/components/discussion/CommentSection';
import PostLikeButtons from '@/components/discussion/PostLikeButtons';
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

  return (
    <PageShell>
      <Link
        href="/discussions"
        className="mb-3 inline-flex items-center gap-0.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
        토론방
      </Link>

      <article>
        <Card className="p-4 sm:p-5">
          <header className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="text-sm font-medium text-foreground">
              {profile?.nickname ?? '알 수 없음'}
            </h1>
            {profile?.is_premium && (
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                PRO
              </span>
            )}
            <time className="text-xs text-muted-foreground" dateTime={post.created_at}>
              {formatRelativeTime(post.created_at)}
            </time>
            <Link
              href={`/stocks/${post.stock_code}`}
              className="ml-auto shrink-0 rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
            >
              {stock?.name ?? post.stock_code}
            </Link>
          </header>

          <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-foreground">
            {post.content}
          </p>
        </Card>

        <div className="mt-3">
          <PostLikeButtons
            postId={post.id}
            authorId={post.user_id}
            initialLikes={post.like_count}
            initialDislikes={post.dislike_count}
            initialComments={post.comment_count}
          />
        </div>
      </article>

      <section className="mt-8">
        <SectionHeader title="댓글" />
        <Card className="p-4">
          <CommentSection postId={post.id} />
        </Card>
      </section>
    </PageShell>
  );
}
