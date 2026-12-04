/**
 * GroupTopCard
 *
 * 홈에 놓는 업종·테마 상위 행 목록(카드 없이 `<ul>`만 내보낸다).
 * 홈이 `SectionHeader`와 `Card`로 감싼다. 행: 순위 | 이름 | ▲n ▼n | 등락률.
 * 서버에서 받은 `groups`(상위 몇 개)를 props로 받는다. 'use client' 없음.
 *
 * `href`(전체 보기 링크)는 홈이 `SectionHeader`에 쓰도록 props에만 둔다. 여기서는 읽지 않는다.
 */

import Link from 'next/link';
import { formatPercent, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { StockGroup } from '@/lib/naver-stocks';

interface Props {
  title: '업종' | '테마';
  href: string;
  groups: StockGroup[];
  basePath: '/rankings/industries' | '/rankings/themes';
}

export default function GroupTopCard({ title, groups, basePath }: Props) {
  return (
    <ul className="divide-y divide-border/70" aria-label={`${title} 상위`}>
      {groups.map((g, idx) => (
        <li key={g.no}>
          <Link
            href={`${basePath}/${g.no}`}
            className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto_4.5rem] items-center gap-x-3 px-4 py-2.5 transition-colors hover:bg-accent/60"
          >
            <span
              className={cn(
                'text-center text-sm tabular-nums',
                idx < 3 ? 'font-bold text-primary' : 'font-medium text-muted-foreground',
              )}
            >
              {idx + 1}
            </span>
            <span className="truncate text-sm font-medium text-foreground">{g.name}</span>
            <span className="text-xs tabular-nums text-muted-foreground">
              <span className="text-up">▲{g.up}</span>
              <span className="mx-1 opacity-40">·</span>
              <span className="text-down">▼{g.down}</span>
            </span>
            <span
              className={cn('text-right text-sm font-semibold tabular-nums', toneClass(g.changeRate))}
            >
              {formatPercent(g.changeRate)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
