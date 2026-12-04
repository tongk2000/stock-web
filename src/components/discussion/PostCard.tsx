/**
 * PostCard
 *
 * 토론글 피드 한 행. /discussions, /search, 홈의 토론 구역에서 공통으로 사용됩니다.
 * 행들은 `PostList`(카드 한 장 안에 구분선으로 나뉜 목록)로 감쌉니다.
 *
 * 모양: 왼쪽에 아바타, 오른쪽에 작성자 줄(닉네임·시각, 끝에 종목 칩) → 본문 → 좋아요·댓글 수.
 * 작은 부품은 `parts.tsx`(토론방·댓글·글 상세와 같이 쓴다).
 *
 * - 이 컴포넌트는 마크업/스타일만 담당하며 데이터 fetch나 상호작용은 부모 책임.
 * - 부모가 stock 이름 / profile 정보를 미리 조회해 props로 넘겨주는 형태로 결합도를 낮춤.
 */

import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { AuthorLine, Avatar, PostStats, StockChip } from './parts';

export interface PostCardData {
  id: string;
  content: string;
  created_at: string;
  like_count: number;
  /** 댓글 수. 조회하지 않은 곳(옛 select)에서는 없을 수 있다 */
  comment_count?: number;
  stock_code: string;
  user_id: string;
}

/** 피드가 posts에서 읽는 열(`PostCardData`와 맞춘다) */
export const POST_CARD_SELECT = 'id, content, created_at, like_count, comment_count, stock_code, user_id';

export interface PostCardProfile {
  nickname: string;
  is_premium: boolean;
}

interface Props {
  post: PostCardData;
  /** 종목명 (없으면 코드를 그대로 노출) */
  stockName?: string;
  /** 작성자 프로필 (없으면 "알 수 없음") */
  profile?: PostCardProfile;
  /** 종목 칩을 숨긴다(한 종목의 글만 보이는 곳) */
  hideStock?: boolean;
}

/** 토론글 행 목록을 담는 카드 */
export function PostList({ children, className }: { children: React.ReactNode; className?: string }) {
  return <Card className={cn('divide-y divide-border/70 overflow-hidden', className)}>{children}</Card>;
}

/** 목록이 오기 전 자리표시자 */
export function PostListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <PostList>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-3 px-4 py-3.5">
          <div className="size-8 shrink-0 animate-pulse rounded-full bg-muted" />
          <div className="min-w-0 flex-1 space-y-2 py-0.5">
            <div className="h-3.5 w-32 animate-pulse rounded bg-muted" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-3 w-16 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </PostList>
  );
}

export default function PostCard({ post, stockName, profile, hideStock = false }: Props) {
  return (
    <Link
      href={`/discussions/${post.id}`}
      className="flex gap-3 px-4 py-3.5 transition-colors hover:bg-accent/60"
    >
      <Avatar nickname={profile?.nickname} />
      <div className="min-w-0 flex-1">
        <AuthorLine nickname={profile?.nickname} isPremium={profile?.is_premium} createdAt={post.created_at}>
          {!hideStock && <StockChip code={post.stock_code} name={stockName} />}
        </AuthorLine>

        <p className="mt-1 line-clamp-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
          {post.content}
        </p>

        <PostStats likeCount={post.like_count} commentCount={post.comment_count ?? 0} className="mt-2" />
      </div>
    </Link>
  );
}
