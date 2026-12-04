'use client';

/**
 * PostComposer
 *
 * 토론 게시판(/discussions)의 글쓰기 상자입니다. 글은 종목 토론방에 올라가므로
 * 먼저 종목을 고르고(검색, 또는 관심·최근 본 종목에서 한 번에) 내용을 씁니다.
 *
 * 등록하면 그 종목의 공식 토론방(`discussion_rooms.is_official`)을 찾아 `posts`에 넣습니다
 * (종목 상세의 `DiscussionSection`이 넣는 것과 같은 열). 로그인한 사용자에게만 보입니다.
 */

import { useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useFavorites } from '@/contexts/FavoritesContext';
import { useRecentStocks } from '@/hooks/useRecentStocks';
import { useStockSuggestions } from '@/hooks/useStockSuggestions';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Avatar } from './parts';

/** 글 길이 상한(DB의 check 제약과 같다) */
const MAX_LENGTH = 1000;
/** 한 번에 고를 수 있게 보이는 관심·최근 본 종목 수 */
const QUICK_PICKS = 8;

type Picked = { code: string; name: string };

export default function PostComposer({
  onPosted,
  onClose,
}: {
  /** 등록에 성공한 뒤 불린다(피드를 다시 읽게) */
  onPosted: () => void;
  onClose: () => void;
}) {
  const { user, nickname } = useAuth();
  const { favorites } = useFavorites();
  const recent = useRecentStocks();
  const [stock, setStock] = useState<Picked | null>(null);
  const [stockQuery, setStockQuery] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const suggestions = useStockSuggestions(stockQuery, stock === null);

  // 관심 종목 먼저, 그다음 최근 본 종목(겹치는 것은 한 번만)
  const quickPicks: Picked[] = [];
  for (const s of [...favorites, ...recent]) {
    if (quickPicks.length >= QUICK_PICKS) break;
    if (!quickPicks.some((p) => p.code === s.code)) quickPicks.push({ code: s.code, name: s.name });
  }

  function pick(s: Picked) {
    setStock(s);
    setStockQuery('');
    setError(null);
    // 종목을 고르면 바로 내용을 쓸 수 있게
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  async function handleSubmit() {
    const text = content.trim();
    if (!user || !stock || !text || submitting) return;
    setSubmitting(true);
    setError(null);

    const supabase = createClient();
    const { data: room } = await supabase
      .from('discussion_rooms')
      .select('id')
      .eq('stock_code', stock.code)
      .eq('is_official', true)
      .maybeSingle();

    if (!room) {
      setError('이 종목의 토론방을 찾지 못했습니다. 다른 종목을 골라 주세요.');
      setSubmitting(false);
      return;
    }

    const { error: insertError } = await supabase.from('posts').insert({
      room_id: room.id,
      stock_code: stock.code,
      user_id: user.id,
      content: text,
    });

    setSubmitting(false);
    if (insertError) {
      setError('글을 등록하지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
      return;
    }
    setContent('');
    onPosted();
  }

  const showSuggestions = stock === null && stockQuery.trim() !== '' && suggestions.length > 0;

  return (
    <Card className="p-4">
      <div className="flex gap-3">
        <Avatar nickname={nickname} />
        <div className="min-w-0 flex-1">
          {/* 1. 종목 고르기 */}
          {stock ? (
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 py-0.5 pl-2 pr-1 text-xs font-semibold text-primary">
                {stock.name}
                <button
                  type="button"
                  onClick={() => setStock(null)}
                  className="flex size-4 items-center justify-center rounded hover:bg-primary/15"
                  aria-label="종목 다시 고르기"
                >
                  <X className="size-3" />
                </button>
              </span>
              <span className="text-xs text-muted-foreground">토론방에 올라갑니다</span>
            </div>
          ) : (
            <div>
              <div className="relative">
                <Search
                  size={14}
                  aria-hidden
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  type="text"
                  value={stockQuery}
                  onChange={(e) => setStockQuery(e.target.value)}
                  placeholder="어느 종목 이야기인가요? 종목명이나 코드로 찾기"
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  aria-label="글을 올릴 종목 찾기"
                  className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/25"
                />
                {showSuggestions && (
                  <div className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-xl border border-border bg-popover py-1 shadow-lg">
                    {suggestions.map((s) => (
                      <button
                        key={s.code}
                        type="button"
                        onClick={() => pick(s)}
                        className="flex w-full items-baseline gap-2 px-3 py-2 text-left transition-colors hover:bg-accent/60"
                      >
                        <span className="truncate text-sm font-medium text-foreground">{s.name}</span>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{s.code}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {quickPicks.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {quickPicks.map((s) => (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => pick(s)}
                      className="rounded-md border border-border bg-card px-2 py-1 text-xs font-medium text-foreground/80 transition-colors hover:border-foreground/30 hover:text-foreground"
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. 내용 */}
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSubmit();
            }}
            placeholder={stock ? '의견을 남겨보세요' : '먼저 위에서 종목을 골라 주세요'}
            disabled={!stock}
            rows={3}
            maxLength={MAX_LENGTH}
            className="mt-3 w-full resize-none bg-transparent text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
          />

          {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between gap-3 border-t border-border/70 pt-3">
        <span className="text-xs tabular-nums text-muted-foreground">
          {content.length} / {MAX_LENGTH}
          <span className="ml-2 hidden sm:inline">Ctrl+Enter로 등록</span>
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            닫기
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!stock || !content.trim() || submitting}
            className={cn(
              'h-9 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90',
              'disabled:cursor-not-allowed disabled:opacity-50',
            )}
          >
            {submitting ? '등록 중...' : '등록'}
          </button>
        </div>
      </div>
    </Card>
  );
}
