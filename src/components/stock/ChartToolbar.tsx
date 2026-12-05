/**
 * 종목 차트 카드의 도구 줄(거래소 전환 · 봉 타입 전환 · 지표 설정 버튼)과 지표 설정 패널(오버레이 · 하단지표 토글).
 *
 * 카드 폭이 넓으면 한 줄, 좁으면(@container @lg 미만) 거래소·지표 설정 / 봉 타입 두 줄. 거래소·봉 타입 목록(`EXCHANGES`, `CANDLE_TYPES`)도 여기 둔다. 상태는 `StockChartSection`이 갖는다.
 */

import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MA_PERIODS } from '@/lib/constants';
import type { CandleType } from '@/types/stock';
import type { IndicatorOptions } from '@/components/chart/CandleChart';
// 이평선 토글 버튼의 accent 색은 차트 선과 같은 표를 쓴다
import { MA_SOLID } from '@/components/chart/chart-constants';

export type ExchangeType = '통합' | 'KRX' | 'NXT';

export const EXCHANGES: ExchangeType[] = ['통합', 'KRX', 'NXT'];
export const CANDLE_TYPES: { value: CandleType; label: string }[] = [
  { value: 'daily', label: '일봉' },
  { value: 'weekly', label: '주봉' },
  { value: 'monthly', label: '월봉' },
];

// 구역 안 작은 전환(거래소·봉 타입·지표 토글)의 공통 모양: `bg-muted p-0.5` 묶음 안의 조각
const SEG_GROUP = 'inline-flex items-center gap-0.5 rounded-lg bg-muted p-0.5';

function segItemClass(active: boolean): string {
  return cn(
    'inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors',
    active
      ? 'bg-card font-semibold text-foreground shadow-xs'
      : 'text-muted-foreground hover:text-foreground',
  );
}

/** 지표 토글 조각. `accentColor`가 있으면 차트 선 색을 작은 점으로 보인다(꺼지면 흐리게) */
function ToggleBtn({
  active,
  onClick,
  children,
  accentColor,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  accentColor?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(segItemClass(active), 'px-2 tabular-nums')}
    >
      {accentColor && (
        <span
          aria-hidden
          className={cn('size-1.5 shrink-0 rounded-full', !active && 'opacity-35')}
          style={{ backgroundColor: accentColor }}
        />
      )}
      {children}
    </button>
  );
}

interface ChartToolbarProps {
  exchange: ExchangeType;
  setExchange: (ex: ExchangeType) => void;
  candleType: CandleType;
  setCandleType: (ct: CandleType) => void;
  showIndicators: boolean;
  setShowIndicators: (show: boolean) => void;
  indicators: IndicatorOptions;
  toggleMA: (period: number) => void;
  toggleFlag: (key: keyof Omit<IndicatorOptions, 'ma'>) => void;
}

export default function ChartToolbar({
  exchange,
  setExchange,
  candleType,
  setCandleType,
  showIndicators,
  setShowIndicators,
  indicators,
  toggleMA,
  toggleFlag,
}: ChartToolbarProps) {
  return (
    <div className="@container mb-2 px-1 pt-1 sm:mb-3 sm:px-0 sm:pt-0">
      <div className="flex flex-wrap items-center gap-2">
        <div className={cn(SEG_GROUP, 'order-1')}>
          {EXCHANGES.map((ex) => {
            const isNxt = ex === 'NXT';
            return (
              <button
                key={ex}
                type="button"
                onClick={() => !isNxt && setExchange(ex)}
                disabled={isNxt}
                aria-pressed={exchange === ex && !isNxt}
                className={cn(
                  segItemClass(exchange === ex && !isNxt),
                  isNxt && 'cursor-not-allowed text-muted-foreground/60 hover:text-muted-foreground/60',
                )}
              >
                {ex}
                {isNxt && (
                  <span className="rounded-md bg-background px-1 py-px text-[11px] font-medium leading-4 text-muted-foreground">
                    준비 중
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="order-3 basis-full @lg:order-2 @lg:basis-auto">
          <div className={SEG_GROUP}>
            {CANDLE_TYPES.map((ct) => (
              <button
                key={ct.value}
                type="button"
                onClick={() => setCandleType(ct.value)}
                aria-pressed={candleType === ct.value}
                className={segItemClass(candleType === ct.value)}
              >
                {ct.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowIndicators(!showIndicators)}
          aria-expanded={showIndicators}
          className={cn(
            'order-2 ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium transition-colors @lg:order-3',
            showIndicators
              ? 'bg-accent text-foreground'
              : 'bg-card text-muted-foreground hover:bg-accent hover:text-foreground',
          )}
        >
          <SlidersHorizontal size={14} />
          <span>지표 설정</span>
          {showIndicators ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* 보조지표 설정 영역 */}
      {showIndicators && (
        <div className="mt-2.5 flex flex-col gap-2.5 border-t border-border/70 pt-2.5">
          {/* 이평선 + BB + 툴팁 (오버레이 그룹) */}
          <div className="flex flex-col gap-1.5 @lg:flex-row @lg:items-center @lg:gap-3">
            <span className="text-xs font-medium text-muted-foreground @lg:w-14">오버레이</span>
            <div className={cn(SEG_GROUP, 'self-start @lg:self-auto')}>
              <span className="px-1.5 text-[11px] font-medium text-muted-foreground">MA</span>
              {MA_PERIODS.map((p) => (
                <ToggleBtn
                  key={p}
                  active={indicators.ma.includes(p)}
                  onClick={() => toggleMA(p)}
                  accentColor={MA_SOLID[p]}
                >
                  {p}
                </ToggleBtn>
              ))}
              <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
              <ToggleBtn active={indicators.bb} onClick={() => toggleFlag('bb')} accentColor="#6366f1">
                BB
              </ToggleBtn>
              <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
              <ToggleBtn active={indicators.tooltip} onClick={() => toggleFlag('tooltip')}>
                툴팁
              </ToggleBtn>
            </div>
          </div>

          {/* 서브 패널 지표 */}
          <div className="flex flex-col gap-1.5 @lg:flex-row @lg:items-center @lg:gap-3">
            <span className="text-xs font-medium text-muted-foreground @lg:w-14">하단지표</span>
            <div className={cn(SEG_GROUP, 'flex-wrap self-start @lg:self-auto')}>
              <ToggleBtn active={indicators.volume} onClick={() => toggleFlag('volume')}>
                VOL
              </ToggleBtn>
              <ToggleBtn active={indicators.rsi} onClick={() => toggleFlag('rsi')} accentColor="#a78bfa">
                RSI
              </ToggleBtn>
              <ToggleBtn active={indicators.obv} onClick={() => toggleFlag('obv')} accentColor="#34d399">
                OBV
              </ToggleBtn>
              <ToggleBtn active={indicators.short} onClick={() => toggleFlag('short')} accentColor="#f59e0b">
                공매도
              </ToggleBtn>
              <ToggleBtn active={indicators.credit} onClick={() => toggleFlag('credit')} accentColor="#f472b6">
                신용
              </ToggleBtn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
