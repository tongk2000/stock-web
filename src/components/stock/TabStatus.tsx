/**
 * TabStatus
 *
 * 종목 상세 탭들의 로딩/에러/빈 상태 공통 표시(카드 한 장 + 가운데 안내 문구).
 * 등락 색(`toneClass`)과 부호 숫자(`signed`)도 탭들이 같이 쓰도록 여기서 내보냅니다.
 */

import { Card, EmptyState } from '@/components/ui/card';

export default function TabStatus({ text }: { text: string }) {
  return (
    <Card>
      <EmptyState className="min-h-[240px]">{text}</EmptyState>
    </Card>
  );
}

/** 부호에 따른 등락 색 클래스. 정의는 `lib/format.ts` */
export { toneClass } from '@/lib/format';

/** 부호 포함 숫자 ("+1,234" / "-1,234" / "0") */
export function signed(value: number): string {
  const s = Math.abs(value).toLocaleString('ko-KR');
  return value > 0 ? `+${s}` : value < 0 ? `-${s}` : '0';
}
