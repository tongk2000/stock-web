/**
 * StockSearch (헤더·하단바 검색창)
 *
 * 통합 검색 입력입니다. 입력하는 동안 종목 자동완성을 보이고, Enter는 검색 페이지로 갑니다.
 *
 * 동작:
 *   - 입력 중: 종목명·코드로 `stocks`를 찾아 후보를 띄운다(`LIMITS.SEARCH_SUGGESTIONS`개, 200ms 디바운스)
 *   - 후보를 누르거나 ↑↓로 고른 뒤 Enter: 그 종목 상세로 이동
 *   - 고르지 않고 Enter(또는 폼 submit): `/search?q=...`(종목과 토론글을 함께 보여줌)
 *   - Esc·바깥 클릭: 후보 닫기
 *   - `/search` 방문 시 현재 쿼리를 입력창에 반영
 */

'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Search } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { LIMITS } from '@/lib/constants';
import { rankStockSuggestions } from '@/lib/recent-stocks';
import { cn } from '@/lib/utils';

type Suggestion = { code: string; name: string; market: string };

const DEBOUNCE_MS = 200;
const MARKET_LABEL: Record<string, string> = { KOSPI: '코스피', KOSDAQ: '코스닥' };

/** compact: 데스크톱 헤더(h-14)용 낮은 입력창(후보는 아래로). 모바일 하단바는 기본값(후보는 위로) */
export default function StockSearch({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const formRef = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState('');
  const [isNavigating, setIsNavigating] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  // ↑↓로 고른 후보. -1이면 고르지 않은 상태(Enter는 검색 페이지로)
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    setIsNavigating(false);
    setOpen(false);
    if (pathname === '/search' && typeof window !== 'undefined') {
      setQuery(new URLSearchParams(window.location.search).get('q') ?? '');
    }
  }, [pathname]);

  // 입력이 멈추면 후보를 찾는다. 늦게 온 앞선 응답은 버린다
  useEffect(() => {
    const q = query.trim();
    // 입력이 비면 목록을 그리지 않으니(showList) 앞선 후보를 지우지 않고 둔다
    if (!q || !open) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      // % _ \ 는 ILIKE 메타문자라 사용자 입력에 그대로 두면 안 됨
      const escaped = q.replace(/([\\%_])/g, '\\$1');
      const supabase = createClient();
      // 이름에 든 것과 코드가 그렇게 시작하는 것을 따로 찾아 합친다(.or()는 입력의 쉼표·괄호에 약하다)
      const [byName, byCode] = await Promise.all([
        supabase.from('stocks').select('code, name, market').ilike('name', `%${escaped}%`).limit(30),
        supabase.from('stocks').select('code, name, market').ilike('code', `${escaped}%`).limit(10),
      ]);
      if (cancelled) return;
      const found = [...(byCode.data ?? []), ...(byName.data ?? [])] as Suggestion[];
      setSuggestions(rankStockSuggestions(q, found, LIMITS.SEARCH_SUGGESTIONS));
      setActiveIndex(-1);
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  // 바깥을 누르면 후보를 닫는다
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!formRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  function goToStock(code: string) {
    setOpen(false);
    setIsNavigating(true);
    router.push(`/stocks/${code}`);
  }

  function goToSearch() {
    const q = query.trim();
    if (!q) return;
    setOpen(false);
    setIsNavigating(true);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const picked = open ? suggestions[activeIndex] : undefined;
    if (picked) goToStock(picked.code);
    else goToSearch();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    // 한글 조합 중의 키 입력은 조합기가 쓰니 건드리지 않는다
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      // -1(고르지 않음)을 한 칸으로 쳐서 끝에서 넘기면 입력으로 돌아온다
      setActiveIndex((i) => ((i + 1 + step + suggestions.length + 1) % (suggestions.length + 1)) - 1);
    }
  }

  const showList = open && query.trim() !== '' && suggestions.length > 0;

  return (
    <form ref={formRef} onSubmit={handleSubmit} role="search" className="relative w-full">
      <Search
        size={16}
        aria-hidden
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
      />
      <input
        type="search"
        name="q"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder={isNavigating ? '검색 중...' : '종목 · 토론글 검색'}
        disabled={isNavigating}
        className={cn(
          'w-full rounded-lg border pl-10 pr-10',
          compact ? 'border-transparent bg-muted' : 'border-input bg-background',
          compact ? 'py-2' : 'py-3',
          'text-foreground placeholder:text-muted-foreground outline-none',
          'focus:border-ring focus:bg-card focus:ring-2 focus:ring-ring/25',
          compact ? 'text-sm' : 'text-base',
          'transition-colors',
          isNavigating && 'cursor-wait opacity-70',
        )}
        autoComplete="off"
        spellCheck={false}
        aria-label="종목 및 토론글 검색"
        role="combobox"
        aria-expanded={showList}
        aria-controls="stock-search-suggestions"
        aria-autocomplete="list"
      />
      {isNavigating && (
        <div className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-muted border-t-foreground" />
      )}

      {showList && (
        <div
          id="stock-search-suggestions"
          role="listbox"
          className={cn(
            'absolute inset-x-0 z-50 overflow-hidden rounded-xl border border-border bg-popover py-1 shadow-lg',
            compact ? 'top-full mt-1.5' : 'bottom-full mb-2',
          )}
        >
          {suggestions.map((s, i) => (
            <button
              key={s.code}
              type="button"
              role="option"
              aria-selected={i === activeIndex}
              // 입력창의 포커스를 뺏지 않게(blur로 목록이 먼저 닫히지 않게) 누름 기본 동작을 막는다
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => goToStock(s.code)}
              onMouseEnter={() => setActiveIndex(i)}
              className={cn(
                'flex w-full items-baseline gap-2 px-3.5 py-2 text-left transition-colors',
                i === activeIndex ? 'bg-accent' : 'hover:bg-accent/60',
              )}
            >
              <span className="truncate text-sm font-medium text-foreground">{s.name}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{s.code}</span>
              <span className="ml-auto shrink-0 text-[11px] text-muted-foreground/80">
                {MARKET_LABEL[s.market] ?? s.market}
              </span>
            </button>
          ))}
          <button
            type="button"
            onPointerDown={(e) => e.preventDefault()}
            onClick={goToSearch}
            className="flex w-full items-center gap-2 border-t border-border px-3.5 py-2 text-left text-xs text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
          >
            <Search size={12} aria-hidden />
            <span className="truncate">&ldquo;{query.trim()}&rdquo; 전체 검색 결과 보기</span>
          </button>
        </div>
      )}
    </form>
  );
}
