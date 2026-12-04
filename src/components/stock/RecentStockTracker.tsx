'use client';

/**
 * RecentStockTracker
 *
 * 종목 상세에 들어오면 그 종목을 '최근 본 종목'에 기록합니다. 화면에는 아무것도 그리지 않습니다.
 */

import { useEffect } from 'react';
import { recordRecentStock } from '@/hooks/useRecentStocks';

export default function RecentStockTracker({ code, name }: { code: string; name: string }) {
  useEffect(() => {
    recordRecentStock({ code, name });
  }, [code, name]);

  return null;
}
