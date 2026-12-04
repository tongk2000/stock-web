/**
 * StockDetailTabs
 *
 * 종목 상세 페이지(/stocks/[code])의 하단 탭 컨테이너입니다.
 * 기본 활성 탭은 '토론방' — 사용자가 종목에 들어왔을 때 가장 자주 보는 영역.
 *
 * roomId가 없으면 토론방 탭은 안내 문구만 표시합니다 (공식 토론방 미생성 종목).
 *
 * 탭 줄은 밑줄 탭(선택은 `border-primary` + 굵게). 여덟 탭이라 모바일은 탭이 내용 폭만큼
 * 놓이고 가로로 밀린다. 오른쪽에 더 있으면 캔버스색 흐림을 깔고, 누른 탭이 화면 밖이면 보이게 스크롤한다.
 * 본문은 각 탭 컴포넌트가 Card로 그린다.
 */

'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { Card, EmptyState } from '@/components/ui/card';
import DiscussionSection from '@/components/discussion/DiscussionSection';
import CompanyInfoSection from '@/components/stock/CompanyInfoSection';
import DisclosureSection from '@/components/stock/DisclosureSection';
import FinanceSection from '@/components/stock/FinanceSection';
import FlowSection from '@/components/stock/FlowSection';
import NewsSection from '@/components/stock/NewsSection';
import QuoteSection from '@/components/stock/QuoteSection';
import ResearchSection from '@/components/stock/ResearchSection';

type TabId = 'info' | 'finance' | 'quote' | 'discussion' | 'news' | 'disclosure' | 'research' | 'flow';

const TABS: { id: TabId; label: string }[] = [
  { id: 'info', label: '기업정보' },
  { id: 'finance', label: '재무' },
  { id: 'quote', label: '시세' },
  { id: 'discussion', label: '토론방' },
  { id: 'news', label: '뉴스' },
  { id: 'disclosure', label: '공시' },
  { id: 'research', label: '리서치' },
  { id: 'flow', label: '수급현황' },
];

interface Props {
  stockCode: string;
  roomId: string | null;
}

export default function StockDetailTabs({ stockCode, roomId }: Props) {
  const [active, setActive] = useState<TabId>('discussion');
  // 좁은 화면에서 탭이 넘치면 오른쪽에 흐림을 깔아 더 있다는 것을 보인다
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [moreRight, setMoreRight] = useState(false);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const update = () => setMoreRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <section className="mt-8">
      <div className="relative border-b border-border">
        <div ref={scrollerRef} className="-mb-px flex overflow-x-auto scrollbar-none sm:gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={(e) => {
                setActive(tab.id);
                // 가로로 밀리는 탭 줄에서 반쯤 가린 탭을 눌렀을 때 보이는 위치로 옮긴다
                e.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
              }}
              aria-pressed={active === tab.id}
              className={cn(
                // 모바일은 내용 폭만큼 놓고 가로로 민다(여덟 탭은 390px에 다 안 들어간다)
                'flex-none whitespace-nowrap border-b-2 px-3 py-2.5 text-sm transition-colors sm:px-3.5',
                active === tab.id
                  ? 'border-primary font-semibold text-foreground'
                  : 'border-transparent font-medium text-muted-foreground hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {moreRight && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-background to-transparent"
          />
        )}
      </div>

      <div className="mt-4">
        {active === 'info' ? (
          <CompanyInfoSection stockCode={stockCode} />
        ) : active === 'discussion' ? (
          roomId ? (
            <DiscussionSection roomId={roomId} stockCode={stockCode} />
          ) : (
            <Placeholder text="공식 토론방이 없습니다." />
          )
        ) : active === 'quote' ? (
          <QuoteSection stockCode={stockCode} />
        ) : active === 'finance' ? (
          <FinanceSection stockCode={stockCode} />
        ) : active === 'research' ? (
          <ResearchSection stockCode={stockCode} />
        ) : active === 'news' ? (
          <NewsSection stockCode={stockCode} />
        ) : active === 'disclosure' ? (
          <DisclosureSection stockCode={stockCode} />
        ) : (
          <FlowSection stockCode={stockCode} />
        )}
      </div>
    </section>
  );
}

function Placeholder({ text }: { text: string }) {
  return (
    <Card>
      <EmptyState className="min-h-[240px]">{text}</EmptyState>
    </Card>
  );
}