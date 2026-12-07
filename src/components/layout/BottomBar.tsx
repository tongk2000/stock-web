'use client';

/**
 * BottomBar
 *
 * 모바일 전용 하단 고정 바입니다. 데스크톱에서는 숨김.
 *
 *   - 검색 입력 (StockSearch 재사용)
 *   - 메뉴 토글 버튼 (LeftNav 드로어 열기/닫기)
 *   - 스크롤 방향에 따라 자동 표시/숨김
 *   - 가상 키보드가 올라오면 바가 키보드 위로 이동 (visualViewport 기반)
 *   - 입력창에 포커스가 있는 동안은 스크롤 방향과 상관없이 보인다
 *
 * iOS 사파리는 검색창을 누르면 키보드를 올리면서 페이지를 스크롤하고, visualViewport의 resize가
 * 키보드 애니메이션 중간 값으로 한 번만 오거나 오지 않을 때가 있다. 그러면 바가 스크롤 때문에
 * 숨거나(아래로 스크롤로 읽힘) 키보드 뒤에 남았다(2026-12-07 사용자: "키보드만 뜨고, 검색창은
 * 위로 안올라오는 경우들이 있어"). 그래서 포커스를 받으면 1초 동안 프레임마다 다시 재고,
 * 창 스크롤에도 다시 잰다.
 *
 * 높이는 위 여백 8px + 입력 줄 48px + 아래 여백(`--bottom-bar-pad`: 홈 인디케이터만큼, 없어도 16px).
 * 합은 `globals.css`의 `--bottom-bar-height`이고 콘텐츠가 가리지 않도록 <body>가 같은 값을 아래 패딩으로 둔다.
 * 2026-12-04까지는 입력 줄이 화면 아래 끝에 8px만 두고 붙어 있었다(실기기에서 답답해 보였다).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import StockSearch from '@/components/stock/StockSearch';
import { useSidebar } from '@/contexts/SidebarContext';
import { useScrollAtTop } from '@/hooks/useScrollAtTop';

export default function BottomBar() {
  const { isOpen, toggle } = useSidebar();
  const isVisible = useScrollAtTop();
  // 키보드가 올라왔을 때 바가 가려지지 않도록 visualViewport 기반 오프셋 계산
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [focused, setFocused] = useState(false);
  const measureUntil = useRef(0);

  const measure = useCallback(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    // 키보드(200px+)와 URL 바 애니메이션(50-70px)을 구분.
    // URL 바가 올라오는 순간 두 값의 업데이트 타이밍 차이로 offset이 URL 바 높이만큼
    // 잘못 계산되어 하단바가 위로 밀리는 현상을 방지한다.
    setKeyboardOffset(offset >= 100 ? offset : 0);
  }, []);

  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return;
    vv.addEventListener('resize', measure);
    vv.addEventListener('scroll', measure);
    window.addEventListener('scroll', measure, { passive: true });
    return () => {
      vv.removeEventListener('resize', measure);
      vv.removeEventListener('scroll', measure);
      window.removeEventListener('scroll', measure);
    };
  }, [measure]);

  // 키보드가 오르내리는 1초 동안 프레임마다 다시 잰다. 이벤트를 놓쳐도 끝값에 맞는다
  const measureForAWhile = () => {
    const running = measureUntil.current > performance.now();
    measureUntil.current = performance.now() + 1000;
    if (running) return;
    const tick = () => {
      measure();
      if (performance.now() < measureUntil.current) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const handleFocus = () => {
    setFocused(true);
    measureForAWhile();
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setFocused(false);
    measureForAWhile();
  };

  // 드로어가 열려 있으면 숨김. 그 외엔 스크롤 방향을 따름 (입력 중·키보드 중엔 강제 노출)
  const hidden = isOpen || (!isVisible && keyboardOffset === 0 && !focused);

  return (
    <div
      onFocus={handleFocus}
      onBlur={handleBlur}
      className={
        'sm:hidden fixed inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur-sm transition-transform duration-200 ease-in-out ' +
        (hidden ? 'translate-y-full' : 'translate-y-0')
      }
      style={{
        bottom: keyboardOffset,
        // 키보드가 올라와 있으면 홈 인디케이터를 피할 필요가 없어 위와 같은 8px만 둔다
        paddingBottom: keyboardOffset === 0 ? 'var(--bottom-bar-pad)' : '0.5rem',
      }}
    >
      {/* 키보드가 올라와 있을 때 바 아래를 카드 색으로 채운다. iOS 26 사파리는 키보드 위에 주소 알약과
          입력 도우미(^ ✓)를 반투명하게 띄워, 바와 키보드 사이로 페이지가 비쳐 보였다(2026-12-07 사용자 화면) */}
      {keyboardOffset > 0 && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-full h-[50vh] bg-card" />
      )}
      <div className="mt-2 flex h-12 items-center gap-2 px-3">
        <div className="min-w-0 flex-1">
          <StockSearch />
        </div>
        <button
          onClick={toggle}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          aria-label={isOpen ? '메뉴 닫기' : '메뉴 열기'}
          aria-expanded={isOpen}
        >
          {isOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </div>
  );
}
