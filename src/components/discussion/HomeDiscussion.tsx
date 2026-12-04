'use client';

/**
 * HomeDiscussion
 *
 * 홈의 토론 구역입니다. 관심 종목이 있으면 그 종목들의 최근 글을 먼저 보이고
 * '전체'로 바꿀 수 있습니다. 없으면 전체 최근 글만 보입니다. 둘 다 몇 개만 미리 보이고
 * 이어 보기는 토론 게시판(`/discussions`)에서 합니다.
 */

import { useState } from 'react';
import { useFavorites } from '@/contexts/FavoritesContext';
import { SectionHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import DiscussionFeed from './DiscussionFeed';

/** 전체 최근 글 미리보기 개수 */
const PREVIEW_COUNT = 6;
/** 관심 종목 글 미리보기 개수. 더 보려면 토론 게시판으로 간다 */
const FAVORITES_COUNT = 10;

type Tab = 'favorites' | 'all';

const TABS: { value: Tab; label: string }[] = [
  { value: 'favorites', label: '관심 종목' },
  { value: 'all', label: '전체' },
];

export default function HomeDiscussion() {
  const { favorites } = useFavorites();
  const hasFavorites = favorites.length > 0;
  // 사용자가 고르기 전에는 관심 종목이 있으면 그쪽을 먼저 보인다
  const [picked, setPicked] = useState<Tab | null>(null);
  const tab: Tab = hasFavorites ? (picked ?? 'favorites') : 'all';

  return (
    <section>
      <SectionHeader title="토론" href="/discussions" linkLabel="전체 토론">
        {hasFavorites && (
          <div className="flex gap-0.5 rounded-lg bg-muted p-0.5">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setPicked(t.value)}
                className={cn(
                  'h-6 rounded-md px-2.5 text-xs font-medium transition-colors',
                  tab === t.value
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                aria-pressed={tab === t.value}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </SectionHeader>
      {tab === 'favorites' ? (
        <DiscussionFeed
          codes={favorites.map((f) => f.code)}
          limit={FAVORITES_COUNT}
          emptyMessage="관심 종목에 아직 토론글이 없습니다."
        />
      ) : (
        <DiscussionFeed limit={PREVIEW_COUNT} />
      )}
    </section>
  );
}
