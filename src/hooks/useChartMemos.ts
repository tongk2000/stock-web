/**
 * 종목 차트 메모(chart_memos 테이블)의 상태와 저장·삭제 훅.
 *
 * 로그인 유저만 차트 날짜 클릭으로 메모를 쓴다(`StockChartSection`의 `handleDateClick`). 저장·삭제는 낙관적 업데이트로 먼저 반영하고 응답 오류는 보지 않는다.
 */

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

/**
 * 메모 상태, 로그인 유저 ID 확인 effect, 저장·삭제 핸들러.
 * 메모 불러오기 effect와 `handleDateClick`은 effect 순서와 린트 때문에 `StockChartSection`에 남겼다.
 */
export function useChartMemos(code: string) {
  // ── 메모 상태 ─────────────────────────────────────────────────────────────────
  const [userId, setUserId] = useState<string | null>(null);
  const [memoRecord, setMemoRecord] = useState<Record<string, string>>({});
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [memoInput, setMemoInput] = useState('');

  const memosMap = useMemo(() => new Map(Object.entries(memoRecord)), [memoRecord]);

  // 로그인 유저 ID 확인
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUserId(session?.user?.id ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  // ── 메모 핸들러 ───────────────────────────────────────────────────────────────
  const saveMemo = useCallback(() => {
    if (!selectedDate || !userId) return;
    const trimmed = memoInput.trim();
    // 낙관적 업데이트
    if (trimmed) {
      setMemoRecord((prev) => ({ ...prev, [selectedDate]: trimmed }));
    } else {
      setMemoRecord((prev) => { const { [selectedDate]: _, ...rest } = prev; return rest; });
    }
    setSelectedDate(null);
    setMemoInput('');
    // Supabase 동기화
    const supabase = createClient();
    if (trimmed) {
      supabase.from('chart_memos').upsert(
        { user_id: userId, stock_code: code, date: selectedDate, content: trimmed },
        { onConflict: 'user_id,stock_code,date' },
      ).then();
    } else {
      supabase.from('chart_memos').delete()
        .eq('user_id', userId).eq('stock_code', code).eq('date', selectedDate).then();
    }
  }, [selectedDate, memoInput, code, userId]);

  const deleteMemo = useCallback((date: string) => {
    if (!userId) return;
    setMemoRecord((prev) => { const { [date]: _, ...rest } = prev; return rest; });
    if (selectedDate === date) { setSelectedDate(null); setMemoInput(''); }
    // Supabase 동기화
    const supabase = createClient();
    supabase.from('chart_memos').delete()
      .eq('user_id', userId).eq('stock_code', code).eq('date', date).then();
  }, [selectedDate, code, userId]);

  return {
    userId, memoRecord, setMemoRecord, memosMap, selectedDate, setSelectedDate, memoInput, setMemoInput,
    saveMemo, deleteMemo,
  };
}
