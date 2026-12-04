/**
 * 토론방 검색 페이지 (서버 컴포넌트)
 *
 * `?q=...` 쿼리 파라미터를 읽어 `DiscussionFeed`에 prop으로 전달합니다.
 * 무한 스크롤은 `DiscussionFeed`(클라이언트)에서 처리합니다.
 * 틀은 `PageShell` + `PageHeader`(검색어가 있으면 설명 줄에 결과 문구).
 */

import DiscussionFeed from '@/components/discussion/DiscussionFeed';
import DiscussionSearchForm from '@/components/discussion/DiscussionSearchForm';
import { PageShell, PageHeader } from '@/components/layout/PageShell';

export const metadata = { title: '토론방' };

export default async function DiscussionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? '';

  return (
    <PageShell>
      <PageHeader title="토론방" description={query ? <>&quot;{query}&quot; 검색 결과</> : undefined} />
      <DiscussionSearchForm defaultValue={query} />
      <DiscussionFeed query={query} />
    </PageShell>
  );
}
