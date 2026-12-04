/**
 * PageShell / PageHeader
 *
 * 모든 페이지가 같은 폭·여백·제목 모양을 쓰도록 하는 본문 틀입니다.
 * 서버 컴포넌트에서 그대로 쓸 수 있게 'use client' 없이 둡니다.
 *
 *   <PageShell>
 *     <PageHeader title="랭킹" description="…" />
 *     …
 *   </PageShell>
 */

import { cn } from '@/lib/utils';

/** 본문 영역. 폭은 모든 페이지가 `max-w-5xl`로 같다(제목 위치가 페이지마다 흔들리지 않게) */
export function PageShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <main className="flex-1 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
      <div className={cn('mx-auto w-full max-w-5xl', className)}>{children}</div>
    </main>
  );
}

/** 페이지 제목 줄. `children`은 제목 오른쪽(모바일은 아래)에 놓인다 */
export function PageHeader({
  title,
  description,
  children,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        'mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </header>
  );
}
