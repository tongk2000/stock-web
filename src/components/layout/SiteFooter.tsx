/**
 * SiteFooter
 *
 * 본문 아래 한 줄 안내입니다(시세 출처와 지연, 투자 참고용 고지).
 */

export default function SiteFooter() {
  return (
    <footer className="border-t border-border px-3 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>시세는 장중 15분가량 늦을 수 있으며, 모든 정보는 투자 참고용입니다.</p>
        <p className="shrink-0">주식 앱</p>
      </div>
    </footer>
  );
}
