'use client';

/**
 * AppHeader
 *
 * 상단 머리입니다.
 *
 * - 데스크톱(sm+): 화면 위에 붙는 h-14 줄. 브랜드(LeftNav와 같은 폭) · 검색 · 지수 띠 · 계정
 * - 모바일: 스크롤과 함께 올라가는 두 줄(브랜드·장 상태 / 가로로 미는 지수 띠). 검색·메뉴는 하단 BottomBar,
 *   계정은 LeftNav 드로어에 있습니다.
 *
 * 데스크톱 높이 h-14(56px)는 LeftNav의 `sm:top-14`와 맞춰야 합니다.
 */

import Link from 'next/link';
import { LogOut, TrendingUp, User } from 'lucide-react';
import StockSearch from '@/components/stock/StockSearch';
import IndexTicker from '@/components/market/IndexTicker';
import { MarketStatus } from '@/components/market/parts';
import { useMarketOverview } from '@/hooks/useMarketOverview';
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
      {/* 모바일: 위 줄은 브랜드와 장 상태, 아래 줄은 가로로 미는 지수 띠.
          한 줄에 같이 두면 폭이 모자라 지수 이름이 잘렸다(2026-12-04 실기기).
          맨 위는 20px(+ 노치만큼) 비워 둔다: iOS는 상태 표시줄 아래로 화면 위쪽을 흐리게 덮어서
          머리를 바로 붙이면 브랜드가 희미하게 보인다 */}
      <div className="border-b border-border bg-card pt-[calc(env(safe-area-inset-top)+1.25rem)] sm:hidden">
        <div className="flex h-12 items-center justify-between gap-3 px-3">
          <Brand />
          <MobileMarketStatus />
        </div>
        <IndexTicker
          extended
          className="h-9 gap-5 overflow-x-auto border-t border-border/70 px-3 scrollbar-none"
        />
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

/** 모바일 머리 오른쪽: 장중인지와 기준 시각(코스피 기준). 받기 전에는 비워 둔다 */
function MobileMarketStatus() {
  const { data } = useMarketOverview();
  const kospi = data?.domestic.find((d) => d.code === 'KOSPI');
  if (!kospi) return null;
  return <MarketStatus status={kospi.marketStatus} tradedAt={kospi.tradedAt} />;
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
