'use client';

// CandleChart의 크로스헤어·클릭 콜백이 최신 prop을 읽는 ref 묶음(메모, onDateClick, 툴팁 on/off, 가리키는 날짜)과
// 그 동기화 effect, 툴팁/상단 인포바 전환, 상단 인포바 메모 버튼 클릭 처리.

import { useEffect, useRef, type RefObject } from 'react';
import { buildDefaultInfoHtml } from '@/lib/chart-format';

export function useCandleChartRefs(
  tooltip: boolean,
  memos: Map<string, string> | undefined,
  onDateClick: ((date: string) => void) | undefined,
  topInfoRef: RefObject<HTMLDivElement | null> | undefined,
) {
  const tooltipRef      = useRef<HTMLDivElement>(null);
  // 스테일 클로저 없이 툴팁 on/off를 crosshairMove 콜백에서 읽기 위한 ref
  const showTooltipRef  = useRef(tooltip);
  // 메모 Map ref — 클릭/크로스헤어 콜백에서 최신 값 읽기 위한 ref
  const memosRef        = useRef<Map<string, string>>(memos ?? new Map());
  const onDateClickRef  = useRef<((date: string) => void) | undefined>(onDateClick);
  // 크로스헤어가 현재 가리키는 날짜 — 모바일에서 탭 좌표 오차 없이 정확한 날짜 전달
  const hoveredDateRef  = useRef<string | null>(null);

  // memos / onDateClick 변경 시 ref 동기화
  useEffect(() => { memosRef.current = memos ?? new Map(); }, [memos]);
  useEffect(() => { onDateClickRef.current = onDateClick; }, [onDateClick]);

  // indicators.tooltip 변경 시 ref 동기화 + 툴팁/인포바 즉시 처리
  useEffect(() => {
    showTooltipRef.current = tooltip;
    if (!tooltip && tooltipRef.current) {
      tooltipRef.current.style.display = 'none';
    }
    const ti = topInfoRef?.current;
    if (ti) {
      if (tooltip) {
        ti.style.display = 'none';
      } else {
        ti.innerHTML = buildDefaultInfoHtml();
        ti.style.display = 'block';
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tooltip, topInfoRef]);

  // 상단 인포바 메모 버튼 클릭 처리
  useEffect(() => {
    const el = topInfoRef?.current;
    if (!el) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.dataset.memoBtn && hoveredDateRef.current && onDateClickRef.current) {
        onDateClickRef.current(hoveredDateRef.current);
      }
    };
    el.addEventListener('click', handleClick);
    return () => el.removeEventListener('click', handleClick);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topInfoRef]);

  return { tooltipRef, showTooltipRef, memosRef, onDateClickRef, hoveredDateRef };
}
