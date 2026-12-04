'use client';

/**
 * RankingTabsCard
 *
 * 홈의 '오늘의 랭킹' 구역입니다. 서버가 미리 읽어 준 목록 여럿(거래대금·인기 검색·상승·하락)을
 * 작은 전환 버튼으로 바꿔 보입니다. 데이터는 다시 받지 않고, '더 보기'는 고른 목록의 전체 페이지로 갑니다.
 */

import { useState } from 'react';
import RankingTable, { type RankingTableRow } from '@/components/stock/RankingTable';
import { SectionHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface RankingTabList {
  key: string;
  label: string;
  metricHeader: string;
  /** '더 보기' 링크. 없으면 링크를 숨긴다 */
  href?: string;
  rows: RankingTableRow[];
}

export default function RankingTabsCard({ title, lists }: { title: string; lists: RankingTabList[] }) {
  const [activeKey, setActiveKey] = useState(lists[0]?.key);
  const active = lists.find((l) => l.key === activeKey) ?? lists[0];

  if (!active) return null;

  return (
    <section>
      <SectionHeader title={title} href={active.href}>
        <div className="flex gap-0.5 rounded-lg bg-muted p-0.5">
          {lists.map((l) => (
            <button
              key={l.key}
              type="button"
              onClick={() => setActiveKey(l.key)}
              className={cn(
                'h-6 whitespace-nowrap rounded-md px-2 text-xs font-medium transition-colors sm:px-2.5',
                l.key === active.key
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
              aria-pressed={l.key === active.key}
            >
              {l.label}
            </button>
          ))}
        </div>
      </SectionHeader>
      <RankingTable rows={active.rows} metricHeader={active.metricHeader} />
    </section>
  );
}
