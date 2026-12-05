/** 최근 본 종목을 localStorage에서 읽고(`useSyncExternalStore`) 기록·삭제하는 훅과 함수. */
'use client';

import { useSyncExternalStore } from 'react';
import { LIMITS, STORAGE_KEYS } from '@/lib/constants';
import { addRecentStock, parseRecentStocks, type StockRef } from '@/lib/recent-stocks';

/** 같은 탭 안의 다른 컴포넌트에 목록이 바뀌었음을 알리는 이벤트 */
const CHANGE_EVENT = 'recent-stocks-change';
const EMPTY: StockRef[] = [];

// useSyncExternalStore는 값이 같으면 같은 참조를 돌려받아야 한다. 저장된 문자열이 그대로면 앞의 배열을 다시 쓴다
let cachedRaw: string | null = null;
let cachedList: StockRef[] = EMPTY;

function getSnapshot(): StockRef[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEYS.RECENT_STOCKS);
  } catch {
    return EMPTY;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedList = raw ? parseRecentStocks(raw) : EMPTY;
  }
  return cachedList;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  // 다른 탭에서 바뀐 것도 따라간다
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function write(list: StockRef[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.RECENT_STOCKS, JSON.stringify(list));
  } catch {
    // 저장소를 못 쓰는 환경(사생활 보호 모드 등)에서는 기억하지 않는다
    return;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** 방금 본 종목을 목록 맨 앞에 기록한다 */
export function recordRecentStock(stock: StockRef) {
  write(addRecentStock(getSnapshot(), stock, LIMITS.RECENT_STOCKS));
}

/** 최근 본 종목 하나를 지운다 */
export function removeRecentStock(code: string) {
  write(getSnapshot().filter((s) => s.code !== code));
}

/**
 * 최근 본 종목 목록(이 브라우저의 localStorage, 최신이 앞).
 * 서버 렌더와 하이드레이션에서는 빈 배열이고 그 뒤에 저장된 값으로 바뀝니다.
 */
export function useRecentStocks(): StockRef[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}
