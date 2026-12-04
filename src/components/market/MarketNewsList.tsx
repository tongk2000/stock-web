/**
 * MarketNewsList
 *
 * 증권 주요 뉴스 행 목록입니다(카드 없이 행만. 부르는 쪽이 `Card`로 감쌉니다).
 * 행을 누르면 네이버 뉴스 원문이 새 창으로 열립니다. `showSummary`면 요약과 썸네일도 보입니다.
 * 서버 컴포넌트에서 쓰도록 'use client' 없이 둡니다.
 */

import type { MarketNewsItem } from '@/lib/naver-stocks';
import { formatRelativeTime } from '@/lib/format';

export default function MarketNewsList({
  items,
  showSummary = false,
}: {
  items: MarketNewsItem[];
  showSummary?: boolean;
}) {
  return (
    <ul className="divide-y divide-border/70">
      {items.map((item) => (
        <li key={item.id}>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-accent/60"
          >
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-sm font-medium leading-snug text-foreground">
                {item.title}
              </p>
              {showSummary && item.summary && (
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {item.summary}
                </p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                {item.press}
                {item.press && item.publishedAt && <span className="mx-1 opacity-50">·</span>}
                {item.publishedAt && formatRelativeTime(item.publishedAt)}
              </p>
            </div>
            {showSummary && item.imageUrl && (
              // 외부(네이버) 썸네일이라 next/image 대신 img를 쓴다
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.imageUrl}
                alt=""
                loading="lazy"
                className="h-16 w-24 shrink-0 rounded-lg border border-border object-cover"
              />
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}
