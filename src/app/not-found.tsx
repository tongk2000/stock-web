/**
 * 404 페이지 — 없는 주소와 `notFound()`(없는 토론글 등)에 보입니다.
 */

import Link from 'next/link';
import { PageShell } from '@/components/layout/PageShell';
import { Card } from '@/components/ui/card';

export const metadata = { title: '페이지를 찾을 수 없습니다' };

export default function NotFound() {
  return (
    <PageShell>
      <Card className="mx-auto mt-6 max-w-md px-6 py-10 text-center sm:mt-12">
        <p className="text-sm font-semibold tabular-nums text-primary">404</p>
        <h1 className="mt-2 text-xl font-bold tracking-tight text-foreground">
          페이지를 찾을 수 없습니다
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          주소가 바뀌었거나 삭제된 글일 수 있습니다.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link
            href="/"
            className="flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            홈으로
          </Link>
          <Link
            href="/rankings"
            className="flex h-9 items-center rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            랭킹 보기
          </Link>
        </div>
      </Card>
    </PageShell>
  );
}
