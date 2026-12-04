'use client';

/**
 * DiscussionBoard
 *
 * 토론 게시판(/discussions) 본문입니다. 왼쪽은 글 피드(최신·인기 전환, 전체·관심 종목 거르기, 본문 검색,
 * 글쓰기, 쪽 번호), 오른쪽(좁은 칸에서는 피드 위의 칩 줄)은 글이 많은 종목과 내 관심 종목 토론방 바로가기입니다.
 *
 * 정렬·범위·검색어·쪽 번호는 주소 쿼리에 있고(`params`. 서버 페이지가 `parseBoardParams`로 읽어 넘긴다)
 * 전환은 `boardHref`로 만든 주소로 이동합니다. 글이 많은 종목(`hotStocks`)도 서버 페이지가 세어 넘겨줍니다.
 */

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PenLine } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useFavorites } from '@/contexts/FavoritesContext';
import { Card, SectionHeader } from '@/components/ui/card';
import { boardHref, type BoardParams, type BoardScope, type BoardSort } from '@/lib/discussion';
import { cn } from '@/lib/utils';
import DiscussionFeed from './DiscussionFeed';
import DiscussionSearchForm from './DiscussionSearchForm';
import PostComposer from './PostComposer';

export interface HotStock {
  code: string;
  name: string;
  count: number;
}

const SORTS: { value: BoardSort; label: string }[] = [
  { value: 'latest', label: '최신' },
  { value: 'popular', label: '인기' },
];

const SCOPES: { value: BoardScope; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'favorites', label: '관심 종목' },
];

export default function DiscussionBoard({ params, hotStocks }: { params: BoardParams; hotStocks: HotStock[] }) {
  const router = useRouter();
  const { user, loading: authLoading, signInWithGoogle } = useAuth();
  const { favorites } = useFavorites();
  const { q: query, sort, scope, page } = params;
  const [composing, setComposing] = useState(false);
  // 글을 올리면 값을 올려 피드를 다시 읽게 한다
  const [reloadKey, setReloadKey] = useState(0);

  // 정렬·범위를 바꾸면 1쪽부터 다시 본다. 화면 위치는 그대로 둔다
  const setSort = (next: BoardSort) => router.push(boardHref({ ...params, sort: next, page: 1 }), { scroll: false });
  const setScope = (next: BoardScope) =>
    router.push(boardHref({ ...params, scope: next, page: 1 }), { scroll: false });

  function startWriting() {
    if (!user) {
      signInWithGoogle('/discussions');
      return;
    }
    setComposing(true);
  }

  return (
    <div className="@container">
      <div className="grid gap-x-6 gap-y-5 @4xl:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0">
          {/* 글쓰기: 닫혀 있으면 한 줄 입구, 열면 종목 고르기 + 내용 */}
          <div className="mb-4">
            {composing && user ? (
              <PostComposer
                onClose={() => setComposing(false)}
                onPosted={() => {
                  setComposing(false);
                  // 방금 올린 글이 맨 위에 오는 처음 상태(최신·전체·1쪽)로 돌아간다
                  router.push(boardHref({}), { scroll: false });
                  setReloadKey((k) => k + 1);
                }}
              />
            ) : (
              <button
                type="button"
                onClick={startWriting}
                disabled={authLoading}
                className="flex h-12 w-full items-center gap-3 rounded-xl border border-border bg-card px-4 text-left text-sm text-muted-foreground transition-colors hover:border-foreground/20"
              >
                <PenLine className="size-4 shrink-0 text-primary" aria-hidden />
                <span className="truncate">
                  {user ? '종목을 골라 의견을 남겨보세요' : '로그인하고 종목 이야기를 나눠보세요'}
                </span>
                <span className="ml-auto shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                  {user ? '글쓰기' : '로그인'}
                </span>
              </button>
            )}
          </div>

          {/* 좁은 칸: 글이 많은 종목을 칩 줄로 */}
          {hotStocks.length > 0 && (
            <div className="-mx-3 mb-4 flex gap-1.5 overflow-x-auto px-3 scrollbar-none sm:mx-0 sm:px-0 @4xl:hidden">
              {hotStocks.map((s) => (
                <Link
                  key={s.code}
                  href={`/stocks/${s.code}`}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-foreground/30"
                >
                  {s.name}
                  <span className="tabular-nums text-muted-foreground">{s.count}</span>
                </Link>
              ))}
            </div>
          )}

          {/* 정렬 · 범위 · 검색 */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Segmented options={SORTS} value={sort} onChange={setSort} label="정렬" />
            <Segmented options={SCOPES} value={scope} onChange={setScope} label="범위" />
            <div className="w-full @xl:ml-auto @xl:w-60">
              <DiscussionSearchForm defaultValue={query} sort={sort} scope={scope} />
            </div>
          </div>

          <DiscussionFeed
            query={query}
            sort={sort}
            codes={scope === 'favorites' ? favorites.map((f) => f.code) : undefined}
            page={page}
            hrefForPage={(p) => boardHref({ ...params, page: p })}
            reloadKey={reloadKey}
            emptyMessage={
              scope === 'favorites'
                ? favorites.length === 0
                  ? '관심 종목이 없습니다. 종목 페이지에서 별표를 누르면 그 종목의 글만 모아 볼 수 있습니다.'
                  : '관심 종목에 아직 토론글이 없습니다.'
                : undefined
            }
          />
        </div>

        {/* 넓은 칸: 오른쪽 옆 단 */}
        <aside className="hidden space-y-6 @4xl:block">
          {hotStocks.length > 0 && (
            <section>
              <SectionHeader title="글이 많은 종목" description="최근 올라온 글 기준" />
              <Card className="overflow-hidden">
                <ul className="divide-y divide-border/70">
                  {hotStocks.map((s, i) => (
                    <li key={s.code}>
                      <Link
                        href={`/stocks/${s.code}`}
                        className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent/60"
                      >
                        <span
                          className={cn(
                            'w-4 text-center text-sm tabular-nums',
                            i < 3 ? 'font-bold text-primary' : 'font-medium text-muted-foreground',
                          )}
                        >
                          {i + 1}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                          {s.name}
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">글 {s.count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          )}

          {favorites.length > 0 && (
            <section>
              <SectionHeader title="관심 종목 토론방" />
              <Card className="flex flex-wrap gap-1.5 p-3">
                {favorites.map((s) => (
                  <Link
                    key={s.code}
                    href={`/stocks/${s.code}`}
                    className="rounded-md bg-primary/10 px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
                  >
                    {s.name}
                  </Link>
                ))}
              </Card>
            </section>
          )}

          <Card className="px-4 py-3.5 text-xs leading-relaxed text-muted-foreground">
            <p className="mb-1 font-semibold text-foreground">이용 안내</p>
            글은 종목마다 있는 토론방에 올라갑니다. 근거 없는 소문이나 매수·매도 권유, 다른 이용자를 향한 비방은
            삼가 주세요. 여기의 글은 투자 판단의 근거가 아니라 참고용 의견입니다.
          </Card>
        </aside>
      </div>
    </div>
  );
}

/** 구역 안 작은 전환(둘 중 하나 고르기) */
function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="flex gap-0.5 rounded-lg bg-muted p-0.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            'h-8 whitespace-nowrap rounded-md px-3 text-[13px] font-medium transition-colors',
            o.value === value
              ? 'bg-card text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
          aria-pressed={o.value === value}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
