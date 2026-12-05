/**
 * 종목 차트 메모 모달. 차트 캔들(날짜)을 누르면 열리고, 메모를 쓰고 저장·삭제한다.
 *
 * 상태와 저장·삭제(`saveMemo`, `deleteMemo`)는 `hooks/useChartMemos.ts`가 갖는다. 모바일은 아래에서 올라오는 시트 모양이다.
 */

import { X } from 'lucide-react';

interface ChartMemoModalProps {
  selectedDate: string;
  setSelectedDate: (date: string | null) => void;
  memoInput: string;
  setMemoInput: (value: string) => void;
  memoRecord: Record<string, string>;
  saveMemo: () => void;
  deleteMemo: (date: string) => void;
}

export default function ChartMemoModal({
  selectedDate,
  setSelectedDate,
  memoInput,
  setMemoInput,
  memoRecord,
  saveMemo,
  deleteMemo,
}: ChartMemoModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center"
      onClick={() => { setSelectedDate(null); setMemoInput(''); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${selectedDate} 메모`}
        className="w-full rounded-t-xl border border-border bg-card px-5 pb-8 pt-4 shadow-lg sm:mx-4 sm:max-w-sm sm:rounded-xl sm:pb-5 sm:pt-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 모바일 드래그 핸들 */}
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border sm:hidden" />

        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">메모</p>
            <p className="text-base font-semibold tabular-nums text-foreground">{selectedDate}</p>
          </div>
          <button
            type="button"
            onClick={() => { setSelectedDate(null); setMemoInput(''); }}
            aria-label="닫기"
            className="-mr-1.5 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        <textarea
          value={memoInput}
          onChange={(e) => setMemoInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) saveMemo(); }}
          placeholder="이 날의 메모를 입력하세요..."
          className="w-full resize-none rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/25"
          rows={4}
          maxLength={500}
          autoFocus
        />

        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs tabular-nums text-muted-foreground">{memoInput.length} / 500</span>
          <div className="flex gap-2">
            {memoRecord[selectedDate] && (
              <button
                type="button"
                onClick={() => deleteMemo(selectedDate)}
                className="h-9 rounded-lg border border-border bg-card px-3 text-sm font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
              >
                삭제
              </button>
            )}
            <button
              type="button"
              onClick={saveMemo}
              className="h-9 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              저장
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
