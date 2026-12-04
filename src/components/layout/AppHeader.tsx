'use client';

/**
 * AppHeader
 *
 * 상단 머리입니다.
 *
 * - 데스크톱(sm+): 화면 위에 붙는 h-14 줄. 브랜드(LeftNav와 같은 폭) · 검색 · 지수 띠 · 계정
 * - 모바일: 스크롤과 함께 올라가는 얇은 줄(브랜드 · 지수 띠). 검색·메뉴는 하단 BottomBar,
 *   계정은 LeftNav 드로어에 있습니다.
 *
 * 데스크톱 높이 h-14(56px)는 LeftNav의 `sm:top-14`와 맞춰야 합니다.
 */

import Link from 'next/link';
import { LogOut, TrendingUp, User } from 'lucide-react';
import StockSearch from '@/components/stock/StockSearch';
import IndexTicker from '@/components/market/IndexTicker';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

/** 브랜드 표시. 헤더와 모바일 드로어 머리가 같이 쓴다 */
export function Brand({ className, onClick }: { className?: string; onClick?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className={cn(
        'flex shrink-0 items-center gap-2 font-bold tracking-tight text-foreground transition-opacity hover:opacity-80',
        className,
      )}
    >
      <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <TrendingUp className="size-4" strokeWidth={2.5} />
      </span>
      <span className="text-[17px]">주식 앱</span>
    </Link>
  );
}

export default function AppHeader() {
  return (
    <>
      <div className="flex h-12 items-center justify-between gap-3 border-b border-border bg-card px-3 sm:hidden">
        <Brand />
        <IndexTicker className="min-w-0 justify-end gap-3 overflow-hidden" />
      </div>

      <header className="sticky top-0 z-40 hidden h-14 border-b border-border bg-card/95 backdrop-blur-sm sm:block">
        <div className="flex h-full items-center">
          <Brand className="h-full w-60 px-5" />
          <div className="flex min-w-0 flex-1 items-center gap-5 px-4 lg:px-6">
            <div className="w-full max-w-sm">
              <StockSearch compact />
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-5">
              <IndexTicker className="hidden lg:flex" />
              <AccountButton />
            </div>
          </div>
        </div>
      </header>
    </>
  );
}

/** 헤더 오른쪽 계정 칸: 로그인 버튼, 또는 프로필과 로그아웃 */
function AccountButton() {
  const { user, nickname, loading, signInWithGoogle, signOut } = useAuth();

  if (loading) {
    return <div className="h-9 w-[4.5rem]" aria-hidden />;
  }

  if (!user) {
    return (
      <button
        onClick={() => signInWithGoogle()}
        className="h-9 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
      >
        로그인
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {user.user_metadata?.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.user_metadata.avatar_url}
          alt=""
          className="size-8 shrink-0 rounded-full object-cover"
        />
      ) : (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <User className="size-4" />
        </div>
      )}
      <span className="hidden max-w-32 truncate text-sm font-medium text-foreground md:block">
        {nickname ?? user.email ?? '사용자'}
      </span>
      <button
        onClick={() => signOut()}
        className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        aria-label="로그아웃"
        title="로그아웃"
      >
        <LogOut className="size-4" />
      </button>
    </div>
  );
}
