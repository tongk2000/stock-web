/**
 * DiscussionSearchForm
 *
 * 토론 검색 폼(`SearchForm`과 같은 모양이고 입력 높이만 h-9, 16px 돋보기). 일반 HTML form이라 엔터 제출 시 `/discussions?q=...`로 네비게이션되어
 * URL 북마크/공유가 가능합니다. 검색하면 쪽 번호는 1쪽으로 돌아가고 정렬·범위는 유지됩니다.
 */

import { Search } from 'lucide-react';

export default function DiscussionSearchForm({
  defaultValue = '',
  sort,
  scope,
}: {
  defaultValue?: string;
  /** 지금 정렬·범위. 기본값이 아니면 검색해도 유지되게 숨은 칸으로 같이 보낸다 */
  sort?: string;
  scope?: string;
}) {
  return (
    <form action="/discussions" method="get" className="relative">
      {sort && sort !== 'latest' && <input type="hidden" name="sort" value={sort} />}
      {scope && scope !== 'all' && <input type="hidden" name="scope" value={scope} />}
      <Search
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
      />
      <input
        type="text"
        name="q"
        defaultValue={defaultValue}
        placeholder="글 내용 검색"
        className="h-9 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/25"
      />
    </form>
  );
}
