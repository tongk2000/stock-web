/**
 * 테마 상세 (서버 컴포넌트)
 *
 * URL: /rankings/themes/[no] (no는 네이버 테마 번호, 숫자)
 *
 * 테마 설명과 소속 종목(등락률 내림차순)을 보여 준다. 종목마다 이 테마에 든 이유 한 줄이 붙어
 * `RankingTable` 대신 이 페이지 전용 목록을 그린다.
 * ETF·ETN(`isStock`이 false)은 우리 종목 상세가 없어 목록에서 뺀다.
 * 숫자가 아니거나 없는 번호면 404.
 */

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { Card, EmptyState } from '@/components/ui/card';
import { fetchStockGroupDetail } from '@/lib/naver-stocks';
import { formatNumber, formatPercent, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';

export const revalidate = 60;

interface Props {
  params: Promise<{ no: string }>;
}

const MARKET_LABEL = { KOSPI: '코스피', KOSDAQ: '코스닥' } as const;

function parseNo(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function generateMetadata({ params }: Props) {
  const { no: raw } = await params;
  const no = parseNo(raw);
  const detail = no === null ? null : await fetchStockGroupDetail('theme', no);
  return { title: detail ? `${detail.group.name} 테마` : '테마' };
}

export default async function ThemeDetailPage({ params }: Props) {
  const { no: raw } = await params;
  const no = parseNo(raw);
  if (no === null) notFound();
  const detail = await fetchStockGroupDetail('theme', no);
  if (!detail) notFound();

  const { group, description, reasons } = detail;
  // ETF·ETN은 우리 종목 상세가 없어 뺀다
  const stocks = detail.stocks.filter((s) => s.isStock);

  return (
    <PageShell>
      <Link
        href="/rankings/themes"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        <span>테마</span>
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

      {description && (
        <Card className="mb-4 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
          {description}
        </Card>
      )}

      {stocks.length === 0 ? (
        <Card>
          <EmptyState>테마에 속한 종목 데이터가 없습니다.</EmptyState>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border/70">
            {stocks.map((s, idx) => {
              const reason = reasons[s.code];
              return (
                <li key={s.code}>
                  <Link
                    href={`/stocks/${s.code}`}
                    className="grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-start gap-x-3 px-4 py-2.5 transition-colors hover:bg-accent/60"
                  >
                    <span
                      className={cn(
                        'pt-0.5 text-center text-sm tabular-nums',
                        idx < 3 ? 'font-bold text-primary' : 'font-medium text-muted-foreground',
                      )}
                    >
                      {idx + 1}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-baseline gap-1.5">
                        <span className="truncate text-sm font-medium text-foreground">
                          {s.name}
                        </span>
                        <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                          {s.code}
                        </span>
                        <span className="shrink-0 text-[11px] text-muted-foreground/70">
                          {MARKET_LABEL[s.market] ?? s.market}
                        </span>
                      </div>
                      {reason && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                          {reason}
                        </p>
                      )}
                    </div>

                    <div className="text-right">
                      <div
                        className={cn(
                          'text-sm font-semibold tabular-nums',
                          toneClass(s.changeRate),
                        )}
                      >
                        {formatPercent(s.changeRate)}
                      </div>
                      <div className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                        {formatNumber(s.price)}원
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </PageShell>
  );
}
