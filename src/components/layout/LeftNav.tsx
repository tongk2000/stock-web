'use client';

/**
 * LeftNav
 *
 * 왼쪽 사이드바 내비게이션입니다(묶음으로 나눈 메뉴 · 관심 종목 · 최근 본 종목 · 화면 테마 전환).
 * 메뉴 묶음은 `navGroups`(홈 / 시장 / 랭킹 / 커뮤니티)에 있습니다.
 *
 * - 데스크톱: 항상 표시 (sticky, top-14 = AppHeader 높이만큼 내려옴). 계정은 AppHeader에 있다
 * - 모바일: 기본 숨김, BottomBar 메뉴 버튼으로 여는 드로어. 드로어 머리에 브랜드, 그 아래 계정
 *           열림 상태는 SidebarContext에서 관리 (BottomBar와 공유)
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  LineChart,
  Globe,
  Factory,
  Tags,
  Newspaper,
  Trophy,
  BarChart3,
  ArrowUpDown,
  Coins,
  Droplets,
  MessageSquare,
  Flame,
  X,
  Monitor,
  Sun,
  Moon,
  LogIn,
  LogOut,
  User,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/components/theme-provider';
import { useFavorites } from '@/contexts/FavoritesContext';
import { FavoriteSortable, dragHandleClass, draggingClass } from '@/components/stock/FavoriteSortable';
import { useSidebar } from '@/contexts/SidebarContext';
import { useAuth } from '@/contexts/AuthContext';
import { removeRecentStock, useRecentStocks } from '@/hooks/useRecentStocks';
import { Brand } from '@/components/layout/AppHeader';

type NavItem = { href: string; label: string; icon: LucideIcon };

/**
 * 메뉴 묶음. 사이트의 큰 갈래 셋(시장을 본다 · 종목을 고른다 · 이야기한다)을 시장 / 랭킹 / 커뮤니티 묶음으로 두고 맨 앞에 홈을 더했다.
 * 묶음 제목이 없는 첫 묶음은 홈이다. 새 페이지는 맞는 묶음에 넣고, 묶음을 더 늘리기 전에
 * 기존 묶음에 들어가는지 먼저 본다.
 */
const navGroups: { title?: string; items: NavItem[] }[] = [
  { items: [{ href: '/', label: '홈', icon: Home }] },
  {
    title: '시장',
    items: [
      { href: '/indices', label: '지수', icon: LineChart },
      { href: '/indicators', label: '시장지표', icon: Globe },
      { href: '/industries', label: '업종', icon: Factory },
      { href: '/themes', label: '테마', icon: Tags },
      { href: '/news', label: '뉴스', icon: Newspaper },
    ],
  },
  {
    title: '랭킹',
    items: [
      { href: '/rankings', label: '랭킹 모아보기', icon: Trophy },
      { href: '/rankings/volume', label: '거래량', icon: BarChart3 },
      { href: '/rankings/movers', label: '등락률', icon: ArrowUpDown },
      { href: '/rankings/valuation', label: '가치·시총', icon: Coins },
      { href: '/rankings/float-volume', label: '유동물량 대비', icon: Droplets },
    ],
  },
  {
    title: '커뮤니티',
    items: [
      { href: '/discussions', label: '토론', icon: MessageSquare },
      { href: '/rankings/trending', label: '토론 인기 종목', icon: Flame },
    ],
  },
];

const NAV_HREFS = navGroups.flatMap((g) => g.items.map((i) => i.href));

/**
 * 지금 주소에 해당하는 메뉴 하나. 주소가 메뉴 경로와 같거나 그 아래일 때 가장 긴 경로를 고른다
 * (`/rankings/volume`에서는 '랭킹 모아보기'가 아니라 '거래량'). 홈은 정확히 `/`일 때만.
 */
function activeNavHref(pathname: string): string | null {
  let best: string | null = null;
  for (const href of NAV_HREFS) {
    const match = href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
    if (match && (best === null || href.length > best.length)) best = href;
  }
  return best;
}

const themeOptions = [
  { value: 'system' as const, label: '시스템', icon: Monitor },
  { value: 'light' as const, label: '라이트', icon: Sun },
  { value: 'dark' as const, label: '다크', icon: Moon },
];

const sectionLabel = 'px-3 pb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground';

export function LeftNav() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { favorites, removeFavorite } = useFavorites();
  const { isOpen, close } = useSidebar();
  const { user, nickname, loading, signInWithGoogle, signOut } = useAuth();
  const recentStocks = useRecentStocks();
  const activeHref = activeNavHref(pathname);

  return (
    <>
      {/* 모바일 배경: 누르면 닫히는 투명한 판. 어둡게 덮는 것은 아래 사이드바의 그림자가 한다.
          화면 위 끝에 닿는 고정 요소에 반투명 검정 배경을 주면 iOS 사파리가 그 색(회색)을
          상태 표시줄 색으로 가져간다(2026-12-04 실기기에서 상태 표시줄이 회색 띠가 됐다) */}
      {isOpen && <div className="fixed inset-0 z-40 sm:hidden" onClick={close} />}

      {/* 사이드바 */}
      <aside
        className={cn(
          // 모바일: 오른쪽에서 슬라이드 인 / 데스크톱: 왼쪽 고정 사이드바
          'fixed top-0 right-0 z-50 flex h-full w-64 flex-col border-l border-sidebar-border bg-sidebar',
          'sm:sticky sm:top-14 sm:right-auto sm:z-auto sm:h-[calc(100vh-3.5rem)] sm:w-60 sm:shrink-0 sm:border-l-0 sm:border-r',
          'transition-transform duration-300 ease-in-out',
          isOpen
            ? 'translate-x-0 max-sm:shadow-[0_0_0_100vmax_rgb(0_0_0/0.5)]'
            : 'translate-x-full sm:translate-x-0',
        )}
      >
        {/* 모바일 드로어 머리 (브랜드 + 닫기) */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border px-4 sm:hidden">
          <Brand onClick={close} />
          <button
            onClick={close}
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
            aria-label="메뉴 닫기"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* 스크롤 영역 */}
        <div className="flex flex-1 flex-col overflow-y-auto">
          {/* 계정 (모바일 드로어에서만. 데스크톱은 헤더에 있다) */}
          {!loading && (
            <div className="border-b border-sidebar-border p-3 sm:hidden">
              {user ? (
                <div className="flex items-center gap-2.5">
                  {user.user_metadata?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.user_metadata.avatar_url}
                      alt=""
                      className="size-9 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <User className="size-4" />
                    </div>
                  )}
                  <p className="min-w-0 flex-1 truncate text-sm font-medium text-sidebar-foreground">
                    {nickname ?? user.email ?? '사용자'}
                  </p>
                  <button
                    onClick={() => {
                      signOut();
                      close();
                    }}
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
                    aria-label="로그아웃"
                    title="로그아웃"
                  >
                    <LogOut className="size-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => signInWithGoogle()}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <LogIn className="size-4" />
                  로그인
                </button>
              )}
            </div>
          )}

          {/* 메뉴: 묶음마다 작은 제목과 항목들 */}
          <nav className="space-y-4 p-3" aria-label="주 메뉴">
            {navGroups.map((group) => (
              <div key={group.title ?? 'home'}>
                {group.title && <p className={sectionLabel}>{group.title}</p>}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = item.href === activeHref;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={close}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors sm:h-[34px]',
                          isActive
                            ? 'bg-primary/10 text-primary'
                            : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                        )}
                      >
                        <Icon className="size-[18px] shrink-0" />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* 즐겨찾기 */}
          <div className="border-t border-sidebar-border p-3">
            <p className={sectionLabel}>관심 종목</p>

            {favorites.length === 0 ? (
              <p className="px-3 py-1 text-xs leading-relaxed text-muted-foreground/80">
                종목 페이지에서 별표를 누르면 여기에 모입니다.
              </p>
            ) : (
              <FavoriteSortable
                layout="list"
                className="space-y-0.5"
                renderItem={(stock, { ref, style, handleProps, isDragging }) => {
                  const isActive = pathname === `/stocks/${stock.code}`;
                  return (
                    <div
                      key={stock.code}
                      ref={ref}
                      style={style}
                      {...handleProps}
                      className={cn(
                        'group flex h-9 items-center gap-1 rounded-lg pl-3 pr-1.5 transition-colors sm:h-8',
                        dragHandleClass,
                        isActive
                          ? 'bg-primary/10 text-primary'
                          : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                        isDragging && cn(draggingClass, 'bg-sidebar-accent'),
                      )}
                    >
                      <Link
                        href={`/stocks/${stock.code}`}
                        onClick={close}
                        className="flex h-full min-w-0 flex-1 items-center gap-2 text-[13px]"
                      >
                        <span className={cn('truncate', isActive ? 'font-semibold' : 'font-medium')}>
                          {stock.name}
                        </span>
                        <span className="shrink-0 text-[11px] tabular-nums opacity-50">{stock.code}</span>
                      </Link>
                      <button
                        onClick={() => removeFavorite(stock.code)}
                        className="flex size-6 shrink-0 items-center justify-center rounded opacity-60 transition-opacity hover:bg-foreground/10 hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-60 sm:group-hover:hover:opacity-100"
                        aria-label={`${stock.name} 즐겨찾기 해제`}
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  );
                }}
              />
            )}
          </div>

          {/* 최근 본 종목 (있을 때만) */}
          {recentStocks.length > 0 && (
            <div className="border-t border-sidebar-border p-3">
              <p className={sectionLabel}>최근 본 종목</p>
              <div className="space-y-0.5">
                {recentStocks.map((stock) => (
                  <div
                    key={stock.code}
                    className="group flex h-9 items-center gap-1 rounded-lg pl-3 pr-1.5 text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground sm:h-8"
                  >
                    <Link
                      href={`/stocks/${stock.code}`}
                      onClick={close}
                      className="flex h-full min-w-0 flex-1 items-center gap-2 text-[13px]"
                    >
                      <span className="truncate font-medium">{stock.name}</span>
                      <span className="shrink-0 text-[11px] tabular-nums opacity-50">{stock.code}</span>
                    </Link>
                    <button
                      onClick={() => removeRecentStock(stock.code)}
                      className="flex size-6 shrink-0 items-center justify-center rounded opacity-60 transition-opacity hover:bg-foreground/10 hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-60 sm:group-hover:hover:opacity-100"
                      aria-label={`${stock.name} 최근 본 종목에서 지우기`}
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 테마 */}
        <div className="flex shrink-0 items-center justify-between border-t border-sidebar-border px-4 py-2.5">
          <span className="text-xs font-medium text-muted-foreground">테마</span>
          <div className="flex gap-0.5 rounded-lg bg-muted p-0.5">
            {themeOptions.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                onClick={() => setTheme(value)}
                className={cn(
                  'flex h-7 w-9 items-center justify-center rounded-md transition-colors',
                  theme === value
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                aria-label={`${label} 테마`}
                aria-pressed={theme === value}
                title={label}
              >
                <Icon className="size-3.5" />
              </button>
            ))}
          </div>
        </div>
      </aside>
    </>
  );
}
