/**
 * Card / SectionHeader
 *
 * 화면의 기본 면과 구역 제목입니다. 카드는 흰 면(`bg-card`)에 테두리 한 줄,
 * 구역 제목은 카드 위에 놓는 작은 제목과 '더 보기' 링크입니다.
 * 서버 컴포넌트에서도 쓰도록 'use client' 없이 둡니다.
 */

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/** 카드에 공통으로 쓰는 클래스. `Link`·`button`처럼 `Card`로 감쌀 수 없는 곳에서 쓴다 */
export const cardClass = 'rounded-xl border border-border bg-card';

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn(cardClass, className)} {...props} />;
}

/** 구역 제목(`h2`)과 오른쪽 링크 */
export function SectionHeader({
  title,
  description,
  href,
  linkLabel = '더 보기',
  children,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** 있으면 오른쪽에 링크를 단다 */
  href?: string;
  linkLabel?: string;
  /** 링크 대신(또는 함께) 오른쪽에 놓을 것 */
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-2.5 flex items-end justify-between gap-3', className)}>
      <div className="min-w-0">
        <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {children}
        {href && (
          <Link
            href={href}
            className="flex items-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            {linkLabel}
            <ChevronRight className="size-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}

/** 카드 안의 빈 상태·안내 문구 */
export function EmptyState({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex min-h-28 items-center justify-center px-4 py-8 text-center text-sm text-muted-foreground',
        className,
      )}
    >
      {children}
    </div>
  );
}
