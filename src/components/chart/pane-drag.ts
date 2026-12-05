// 캔들 차트 패널 드래그: 모바일 핀치 차단과 구분선 롱프레스 드래그(터치), 데스크톱 패널 리사이즈 뒤 높이 저장(mouseup).
// 리스너를 붙이고, 같은 순서로 떼는 정리 함수를 돌려준다.

import type { IChartApi } from 'lightweight-charts';

export function attachPaneDrag(
  el: HTMLDivElement,
  chart: IChartApi,
  repositionLegends: () => void,
  saveSubHeights: () => void,
): () => void {
  // ── 모바일 터치 핸들러 ────────────────────────────────────────────────────────

  // (A) 핀치 제스처를 사파리가 가로채지 않도록 차단 (passive:false 필수)
  const blockPinch = (e: TouchEvent) => {
    if (e.touches.length >= 2) e.preventDefault();
  };

  // (B) 구분선 롱프레스 드래그
  //     enableResize:false 로 기본 드래그 비활성화 → 한 손가락 500ms 유지 시에만 이동
  const SEP_HIT  = 16; // 히트 영역 px
  const LP_MS    = 500; // 롱프레스 판정 ms
  const MOVE_THR = 8;  // 이 이상 움직이면 롱프레스 취소 px

  let sepState: 'idle' | 'detecting' | 'dragging' = 'idle';
  let lpTimer: ReturnType<typeof setTimeout> | null = null;
  let sepIdx = -1;
  let sepTid = -1;   // touch identifier
  let sepY0  = 0;
  let baseH: number[] = [];

  const getSepYs = (): number[] => {
    const ys: number[] = [];
    let y = 0;
    for (const p of chart.panes().slice(0, -1)) { y += p.getHeight(); ys.push(y); }
    return ys;
  };

  const onSepStart = (e: TouchEvent) => {
    // 멀티터치 진입 시 롱프레스 취소
    if (e.touches.length >= 2) {
      if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }
      sepState = 'idle'; sepIdx = -1;
      return;
    }
    if (e.touches.length !== 1 || sepState !== 'idle') return;

    const t = e.touches[0];
    const rect = el.getBoundingClientRect();
    const y = t.clientY - rect.top;
    const idx = getSepYs().findIndex(sy => Math.abs(y - sy) < SEP_HIT);
    if (idx === -1) return;

    e.preventDefault(); // 구분선 근처는 스크롤 차단 후 롱프레스 판정
    sepState = 'detecting';
    sepIdx   = idx;
    sepY0    = y;
    sepTid   = t.identifier;

    lpTimer = setTimeout(() => {
      if (sepState === 'detecting') {
        sepState = 'dragging';
        baseH = chart.panes().map(p => p.getHeight());
      }
    }, LP_MS);
  };

  const onSepMove = (e: TouchEvent) => {
    if (sepState === 'idle') return;
    const t = Array.from(e.touches).find(x => x.identifier === sepTid);
    if (!t) return;

    const rect = el.getBoundingClientRect();
    const y = t.clientY - rect.top;

    if (sepState === 'detecting') {
      if (Math.abs(y - sepY0) > MOVE_THR) {
        if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }
        sepState = 'idle';
      }
      return;
    }

    // dragging
    e.preventDefault();
    const delta = y - sepY0;
    const panes = chart.panes();
    panes[sepIdx].setHeight(Math.max(50, baseH[sepIdx] + delta));
    if (sepIdx + 1 < panes.length)
      panes[sepIdx + 1].setHeight(Math.max(50, baseH[sepIdx + 1] - delta));
    repositionLegends();
  };

  const onSepEnd = (e: TouchEvent) => {
    if (sepState === 'idle') return;
    if (Array.from(e.touches).some(x => x.identifier === sepTid)) return;

    if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }

    if (sepState === 'dragging') saveSubHeights();
    sepState = 'idle'; sepIdx = -1;
  };

  el.addEventListener('touchstart', blockPinch,  { passive: false });
  el.addEventListener('touchmove',  blockPinch,  { passive: false });
  el.addEventListener('touchstart', onSepStart,  { passive: false });
  el.addEventListener('touchmove',  onSepMove,   { passive: false });
  el.addEventListener('touchend',   onSepEnd);
  // 데스크톱은 lwc 기본 패널 리사이즈를 쓰므로 마우스를 뗄 때 높이를 저장한다
  el.addEventListener('mouseup',    saveSubHeights);

  return () => {
    el.removeEventListener('touchstart', blockPinch);
    el.removeEventListener('touchmove',  blockPinch);
    el.removeEventListener('touchstart', onSepStart);
    el.removeEventListener('touchmove',  onSepMove);
    el.removeEventListener('touchend',   onSepEnd);
    el.removeEventListener('mouseup',    saveSubHeights);
    if (lpTimer) clearTimeout(lpTimer);
  };
}
