/**
 * PostCard
 *
 * 토론글 피드 한 행. /discussions, /search, 홈·즐겨찾기 피드에서 공통으로 사용됩니다.
 * 행들은 `PostList`(카드 한 장 안에 구분선으로 나뉜 목록)로 감쌉니다.
 *
 * - 이 컴포넌트는 마크업/스타일만 담당하며 데이터 fetch나 상호작용은 부모 책임.
 * - 부모가 stock 이름 / profile 정보를 미리 조회해 props로 넘겨주는 형태로 결합도를 낮춤.
 */

import Link from 'next/link';
import { ThumbsUp } from 'lucide-react';
import { formatRelativeTime } from '@/lib/format';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface PostCardData {
  id: string;
  content: string;
  created_at: string;
  like_count: number;
  stock_code: string;
  user_id: string;
}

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
        <div key={i} className="space-y-2 px-4 py-3.5">
          <div className="h-3.5 w-40 animate-pulse rounded bg-muted" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </PostList>
  );
}

export default function PostCard({ post, stockName, profile }: Props) {
  return (
    <Link
      href={`/discussions/${post.id}`}
      className="block px-4 py-3.5 transition-colors hover:bg-accent/60"
    >
      <div className="mb-1.5 flex items-center gap-2 text-xs">
        <span className="shrink-0 rounded-md bg-primary/10 px-1.5 py-0.5 font-semibold text-primary">
          {stockName ?? post.stock_code}
        </span>
        <span className="truncate font-medium text-foreground/80">
          {profile?.nickname ?? '알 수 없음'}
        </span>
        {profile?.is_premium && (
          <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
            PRO
          </span>
        )}
        <span className="ml-auto shrink-0 text-muted-foreground">
          {formatRelativeTime(post.created_at)}
        </span>
      </div>

      <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
        {post.content}
      </p>

      {post.like_count > 0 && (
        <div className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
          <ThumbsUp size={11} />
          <span className="tabular-nums">{post.like_count}</span>
        </div>
      )}
    </Link>
  );
}
