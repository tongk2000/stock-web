/**
 * Pagination
 *
 * 쪽 번호 줄입니다(이전 · 1 … 4 5 6 … 20 · 다음). 쪽이 하나뿐이면 아무것도 그리지 않습니다.
 *
 * - `hrefFor`를 주면 칸이 링크다(주소에 쪽 번호가 남는 목록: 토론 게시판, 테마).
 * - `onPageChange`를 주면 칸이 버튼이다(주소가 없는 목록: 종목 토론방 탭).
 *
 * 어느 칸을 보일지는 `lib/pagination.ts`의 `paginationItems`가 정합니다.
 * 훅을 쓰지 않아 서버·클라이언트 어디서나 쓸 수 있습니다.
 */

import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { paginationItems } from '@/lib/pagination';
import { cn } from '@/lib/utils';

interface Props {
  page: number;
  totalPages: number;
  hrefFor?: (page: number) => string;
  onPageChange?: (page: number) => void;
  className?: string;
}

const CELL =
  'flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm tabular-nums transition-colors';
const CELL_IDLE = 'text-muted-foreground hover:bg-accent hover:text-foreground';
const CELL_CURRENT = 'bg-foreground font-semibold text-background';
const CELL_DISABLED = 'cursor-not-allowed text-muted-foreground/40';

export function Pagination({ page, totalPages, hrefFor, onPageChange, className }: Props) {
  if (totalPages <= 1) return null;

  // 한 칸: 링크나 버튼. 지금 쪽과 갈 수 없는 칸(처음에서의 '이전')은 누를 수 없는 글자
  const cell = (target: number, content: React.ReactNode, label: string, key: string) => {
    const isCurrent = target === page;
    const disabled = target < 1 || target > totalPages;
    if (isCurrent || disabled) {
      return (
        <span
          key={key}
          aria-current={isCurrent ? 'page' : undefined}
          aria-disabled={disabled || undefined}
          aria-label={label}
          className={cn(CELL, isCurrent ? CELL_CURRENT : CELL_DISABLED)}
        >
          {content}
        </span>
      );
    }
    return hrefFor ? (
      <Link key={key} href={hrefFor(target)} aria-label={label} className={cn(CELL, CELL_IDLE)}>
        {content}
      </Link>
    ) : (
      <button
        key={key}
        type="button"
        onClick={() => onPageChange?.(target)}
        aria-label={label}
        className={cn(CELL, CELL_IDLE)}
      >
        {content}
      </button>
    );
  };

  return (
    <nav aria-label="쪽 이동" className={cn('flex items-center justify-center gap-0.5', className)}>
      {cell(page - 1, <ChevronLeft className="size-4" />, '이전 쪽', 'prev')}
      {paginationItems(page, totalPages).map((item, i) =>
        item === 'gap' ? (
          <span key={`gap-${i}`} aria-hidden className="flex h-9 w-6 items-center justify-center text-sm text-muted-foreground/60">
            …
          </span>
        ) : (
          cell(item, item, `${item}쪽`, `page-${item}`)
        ),
      )}
      {cell(page + 1, <ChevronRight className="size-4" />, '다음 쪽', 'next')}
    </nav>
  );
}
