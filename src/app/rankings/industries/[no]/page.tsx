/**
 * 업종 상세 (서버 컴포넌트)
 *
 * URL: /rankings/industries/[no] (no는 네이버 업종 번호, 숫자)
 *
 * 업종에 속한 종목의 실시간 등락률(내림차순). 숫자가 아니거나 없는 번호면 404.
 */

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import RankingTable from '@/components/stock/RankingTable';
import { fetchStockGroupDetail, liveToRankingRows } from '@/lib/naver-stocks';
import { formatPercent, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';

export const revalidate = 60;

interface Props {
  params: Promise<{ no: string }>;
}

function parseNo(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function generateMetadata({ params }: Props) {
  const { no: raw } = await params;
  const no = parseNo(raw);
  const detail = no === null ? null : await fetchStockGroupDetail('industry', no);
  return { title: detail ? `${detail.group.name} 업종` : '업종' };
}

export default async function IndustryDetailPage({ params }: Props) {
  const { no: raw } = await params;
  const no = parseNo(raw);
  if (no === null) notFound();
  const detail = await fetchStockGroupDetail('industry', no);
  if (!detail) notFound();

  const { group, stocks } = detail;

  return (
    <PageShell>
      <Link
        href="/rankings/industries"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        <span>업종</span>
      </Link>

      <PageHeader
        title={group.name}
        description={
          <span className="tabular-nums">
            종목 {group.total}개 · <span className="text-up">상승 {group.up}</span> ·{' '}
            <span className="text-down">하락 {group.down}</span> · 평균{' '}
            <span className={cn('font-medium', toneClass(group.changeRate))}>
              {formatPercent(group.changeRate)}
            </span>
          </span>
        }
      />

      <RankingTable
        rows={liveToRankingRows(stocks, 'changeRate')}
        metricHeader="등락률"
        emptyMessage="업종에 속한 종목 데이터가 없습니다."
      />
    </PageShell>
  );
}
