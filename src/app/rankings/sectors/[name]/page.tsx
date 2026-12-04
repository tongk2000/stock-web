/**
 * 섹터 드릴다운 (서버 컴포넌트)
 *
 * URL: /rankings/sectors/[name] (name은 URL-encoded KRX 업종명)
 *
 * 해당 섹터에 속한 종목들의 오늘 등락률/거래대금을 보여줍니다.
 * 등락률 내림차순 정렬. 제목 위에 섹터 목록으로 돌아가는 작은 링크가 있습니다.
 */

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import RankingTable from '@/components/stock/RankingTable';
import { getSectorConstituents } from '@/lib/rankings';

export const revalidate = 60;

interface Props {
  params: Promise<{ name: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { name } = await params;
  return { title: `${decodeURIComponent(name)} 섹터` };
}

export default async function SectorDetailPage({ params }: Props) {
  const { name: encoded } = await params;
  const sector = decodeURIComponent(encoded);
  const rows = await getSectorConstituents(sector);

  return (
    <PageShell>
      <Link
        href="/rankings/sectors"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        <span>섹터 랭킹</span>
      </Link>

      <PageHeader title={sector} description="해당 섹터에 속한 종목의 오늘 등락률." />

      <RankingTable
        rows={rows}
        metricHeader="등락률"
        emptyMessage="섹터에 속한 종목 데이터가 없습니다."
      />
    </PageShell>
  );
}
