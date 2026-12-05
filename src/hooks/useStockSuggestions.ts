/** 입력 중인 검색어로 `stocks`에서 종목 후보를 찾는 훅(디바운스). 검색창과 글쓰기가 쓴다. */
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { LIMITS } from '@/lib/constants';
import { rankStockSuggestions } from '@/lib/recent-stocks';

export type StockSuggestion = { code: string; name: string; market: string };

/** 입력이 멈춘 뒤 조회하기까지 기다리는 시간 */
const DEBOUNCE_MS = 200;

/**
 * 입력 중인 검색어로 `stocks`에서 종목 후보를 찾습니다(이름에 든 것 + 코드가 그렇게 시작하는 것,
 * `LIMITS.SEARCH_SUGGESTIONS`개). `enabled`가 false거나 검색어가 비면 조회하지 않고 앞선 후보를 그대로 둡니다
 * (비었을 때 목록을 숨기는 것은 쓰는 쪽 몫). 늦게 온 앞선 응답은 버립니다.
 * 헤더 검색창(`StockSearch`)과 토론 글쓰기의 종목 고르기(`PostComposer`)가 씁니다.
 */
export function useStockSuggestions(query: string, enabled = true): StockSuggestion[] {
  const [suggestions, setSuggestions] = useState<StockSuggestion[]>([]);

  useEffect(() => {
    const q = query.trim();
    if (!q || !enabled) return;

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
      const found = [...(byCode.data ?? []), ...(byName.data ?? [])] as StockSuggestion[];
      setSuggestions(rankStockSuggestions(q, found, LIMITS.SEARCH_SUGGESTIONS));
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, enabled]);

  return suggestions;
}
