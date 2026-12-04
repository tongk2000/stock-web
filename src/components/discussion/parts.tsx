/**
 * 토론 화면의 작은 표시 부품: 아바타, 작성자 줄, PRO 배지, 종목 칩, 반응 수.
 * 글 목록·토론방·댓글·글 상세가 같은 모양을 쓰도록 여기 한 곳에 둡니다.
 * 상태가 없어 서버·클라이언트 어디서나 쓸 수 있습니다.
 */

import Link from 'next/link';
import { MessageSquare, ThumbsUp, User } from 'lucide-react';
import { UNKNOWN_AUTHOR, avatarInitial, hashIndex } from '@/lib/discussion';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';

// 닉네임으로 고르는 아바타 색(옅은 바탕 + 같은 계열 글자). 강조색 규약의 예외로, 사람을 가려 보는 데만 쓴다
const AVATAR_TONES = [
  'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  'bg-orange-500/15 text-orange-700 dark:text-orange-300',
  'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
];

const AVATAR_SIZES = {
  sm: 'size-6 text-[11px]',
  md: 'size-8 text-[13px]',
  lg: 'size-10 text-base',
};
// 닉네임이 없을 때(비로그인의 글쓰기 상자, 지워진 사용자) 쓰는 사람 아이콘의 크기
const AVATAR_ICON_SIZES = { sm: 'size-3.5', md: 'size-4', lg: 'size-5' };

/** 닉네임 첫 글자 아바타. 같은 닉네임은 늘 같은 색이고, 닉네임이 없으면 회색 사람 아이콘 */
export function Avatar({
  nickname,
  size = 'md',
  className,
}: {
  nickname: string | null | undefined;
  size?: keyof typeof AVATAR_SIZES;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 select-none items-center justify-center rounded-full font-semibold',
        AVATAR_SIZES[size],
        nickname ? AVATAR_TONES[hashIndex(nickname, AVATAR_TONES.length)] : 'bg-muted text-muted-foreground',
        className,
      )}
    >
      {nickname ? avatarInitial(nickname) : <User className={AVATAR_ICON_SIZES[size]} />}
    </span>
  );
}

export function ProBadge() {
  return (
    <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-amber-600 dark:text-amber-400">
      PRO
    </span>
  );
}

/** 닉네임 · PRO · 시각 한 줄. `children`은 줄 오른쪽 끝(종목 칩, 삭제 버튼 등) */
export function AuthorLine({
  nickname,
  isPremium = false,
  createdAt,
  children,
  className,
}: {
  nickname: string | null | undefined;
  isPremium?: boolean;
  createdAt: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex min-w-0 items-center gap-1.5', className)}>
      <span className="truncate text-sm font-semibold text-foreground">{nickname ?? UNKNOWN_AUTHOR}</span>
      {isPremium && <ProBadge />}
      <time dateTime={createdAt} className="shrink-0 text-xs text-muted-foreground">
        {formatRelativeTime(createdAt)}
      </time>
      {children && <span className="ml-auto flex shrink-0 items-center gap-1 pl-2">{children}</span>}
    </div>
  );
}

const STOCK_CHIP = 'inline-flex max-w-40 shrink-0 items-center rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-semibold text-primary';

/** 종목 칩. `asLink`면 종목 상세로 가는 링크(행 전체가 이미 링크인 곳에서는 끈다) */
export function StockChip({
  code,
  name,
  asLink = false,
}: {
  code: string;
  name?: string | null;
  asLink?: boolean;
}) {
  const label = <span className="truncate">{name ?? code}</span>;
  return asLink ? (
    <Link href={`/stocks/${code}`} className={cn(STOCK_CHIP, 'transition-colors hover:bg-primary/15')}>
      {label}
    </Link>
  ) : (
    <span className={STOCK_CHIP}>{label}</span>
  );
}

/** 좋아요·댓글 수(누를 수 없는 표시용). 0이어도 자리를 지켜 행 높이가 고르다 */
export function PostStats({
  likeCount,
  commentCount,
  className,
}: {
  likeCount: number;
  commentCount: number;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-3 text-xs text-muted-foreground', className)}>
      <span className={cn('flex items-center gap-1', likeCount > 0 && 'text-foreground/80')}>
        <ThumbsUp className="size-3.5" aria-hidden />
        <span className="tabular-nums">{likeCount}</span>
        <span className="sr-only">좋아요</span>
      </span>
      <span className={cn('flex items-center gap-1', commentCount > 0 && 'text-foreground/80')}>
        <MessageSquare className="size-3.5" aria-hidden />
        <span className="tabular-nums">{commentCount}</span>
        <span className="sr-only">댓글</span>
      </span>
    </div>
  );
}
