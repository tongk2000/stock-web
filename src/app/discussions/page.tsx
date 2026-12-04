/**
 * 토론 게시판 (서버 컴포넌트)
 *
 * URL: /discussions?q=...&sort=popular&scope=favorites&page=2 (기본값은 생략)
 *
 * 주소 쿼리(검색어·정렬·범위·쪽 번호)를 `parseBoardParams`로 읽고, 최근 글에서 종목별 글 수를 세어
 * '글이 많은 종목'을 만들어 `DiscussionBoard`(클라이언트: 피드, 전환, 글쓰기, 쪽 번호)에 넘깁니다.
 * 틀은 `PageShell` + `PageHeader`(검색어가 있으면 설명 줄에 결과 문구).
 */

import DiscussionBoard, { type HotStock } from '@/components/discussion/DiscussionBoard';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { countPostsByStock, parseBoardParams } from '@/lib/discussion';
import { createClient } from '@/lib/supabase/server';

export const metadata = { title: '토론' };

/** '글이 많은 종목'을 셀 때 보는 최근 글 수 */
const HOT_SAMPLE_POSTS = 500;
/** '글이 많은 종목'에 보이는 종목 수 */
const HOT_STOCKS = 8;

async function fetchHotStocks(): Promise<HotStock[]> {
  const supabase = await createClient();
  const { data: posts } = await supabase
    .from('posts')
    .select('stock_code, created_at')
    .order('created_at', { ascending: false })
    .limit(HOT_SAMPLE_POSTS);

  const counts = countPostsByStock((posts ?? []) as { stock_code: string; created_at: string }[], HOT_STOCKS);
  if (counts.length === 0) return [];

  const { data: stocks } = await supabase
    .from('stocks')
    .select('code, name')
    .in('code', counts.map((c) => c.code));
  const names = new Map((stocks ?? []).map((s) => [s.code as string, s.name as string]));

  return counts.map((c) => ({ code: c.code, name: names.get(c.code) ?? c.code, count: c.count }));
}

export default async function DiscussionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; scope?: string; page?: string }>;
}) {
  const params = parseBoardParams(await searchParams);
  const query = params.q;
  const hotStocks = await fetchHotStocks();

  return (
    <PageShell>
      <PageHeader
        title="토론"
        description={
          query ? <>&quot;{query}&quot; 검색 결과</> : '종목 이야기를 나누는 곳. 글은 종목마다 있는 토론방에 올라갑니다.'
        }
      />
      <DiscussionBoard params={params} hotStocks={hotStocks} />
    </PageShell>
  );
}
