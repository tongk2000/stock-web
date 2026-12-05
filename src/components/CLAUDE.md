# `src/components/` 화면 부품

위: [src 입구](../CLAUDE.md) → [저장소 규칙](../../CLAUDE.md). 위 문서의 규칙은 여기서 되풀이하지 않는다.

## 이 폴더

화면만 맡는다. 조회·계산은 `src/lib/`, 전역 상태는 `src/contexts/`, 훅은 `src/hooks/`, 라우트·API는 `src/app/`. 이 문서에는 디자인 규약과 여러 하위 폴더에 걸친 규칙만 있다. 한 폴더의 기호와 함정은 그 폴더의 안내에 있다(그 폴더의 파일을 읽으면 같이 온다).

| 하위 | 맡는 일 | 안내 |
| --- | --- | --- |
| `stock/` | 종목 상세(차트 영역, 투자 정보 패널, 여덟 탭, 호가, 재무, 리서치, 동일업종 비교), 랭킹 표(종목·업종·테마), 검색창(자동완성), 즐겨찾기, 최근 본 종목 기록 | [stock](stock/CLAUDE.md) |
| `chart/` | `CandleChart`(`lightweight-charts` 래퍼)와 그 조각: 시리즈·패널, 크로스헤어·툴팁, 패널 높이 드래그, legend | [chart](chart/CLAUDE.md) |
| `discussion/` | 토론 게시판, 종목 토론방, 피드, 댓글, 좋아요·싫어요, 공용 부품(`parts.tsx`) | [discussion](discussion/CLAUDE.md) |
| `market/` | 시장 지수·지표·뉴스: 헤더 지수 띠, 홈 지수 구역, 지수 페이지 본문·차트, 시장지표 표·타일, 홈 랭킹 전환 카드, 업종·테마 상위, 주요 뉴스 목록 | [market](market/CLAUDE.md) |
| `layout/` | 앱 쉘: 머리, 사이드바, 모바일 하단 바, 꼬리말, 페이지 틀(`PageShell`), Query Provider | [layout](layout/CLAUDE.md) |
| `ui/` | 공용 면·제목(`card.tsx`), 쪽 번호 줄(`pagination.tsx`) | 이 문서 |
| `search/` | `/search` 검색 폼 | 이 문서 |
| `theme-provider.tsx` | 테마 Provider와 `useTheme` | 이 문서 |

큰 파일은 통째로 읽지 말고 `python3 docs/outline.py <파일>`로 범위를 본다. 폴더를 주면(`python3 docs/outline.py src/components/stock`) 파일마다 줄 수와 첫 설명이 나온다.

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 종목 상세(차트 영역·투자 정보·탭), 랭킹 표, 검색창, 즐겨찾기 | [stock 안내](stock/CLAUDE.md) | |
| 캔들 차트 그리기(패널, 색, 툴팁, 제스처) | [chart 안내](chart/CLAUDE.md) | 종목과 지수가 같이 쓴다 |
| 토론(게시판·토론방·댓글·반응) | [discussion 안내](discussion/CLAUDE.md) | |
| 시장 지수·시장지표·뉴스·홈 랭킹 카드 | [market 안내](market/CLAUDE.md) | |
| 머리·메뉴·하단 바·페이지 틀 | [layout 안내](layout/CLAUDE.md) | |
| 카드·구역 제목·빈 상태 | `ui/card.tsx` `Card`, `cardClass`, `SectionHeader`, `EmptyState` | '디자인 규약' |
| 쪽 번호 줄 | `ui/pagination.tsx` `Pagination`, `CELL` | `lib/pagination.ts` `paginationItems`, `totalPagesOf`, `parsePage`. 쓰는 곳 `DiscussionFeed`, `DiscussionSection`, `app/themes/page.tsx` |
| `/search` 검색 폼 | `search/SearchForm.tsx` | Enter는 `/search?q=`. 토론 검색 폼은 `discussion/DiscussionSearchForm.tsx` |
| 테마(light/dark/system) | `theme-provider.tsx` `ThemeProvider`, `useTheme` | 플래시 방지 스크립트는 [app 안내](../app/CLAUDE.md) |

## 디자인 규약

2026-12-04 전면 개편 때 정했다(사용자: "정돈된 느낌으로 전반적으로 개편"). 새 화면도 이 틀을 쓴다. 토큰은 `app/globals.css`.

| 무엇 | 이렇게 |
| --- | --- |
| 페이지 틀 | `layout/PageShell.tsx`의 `PageShell`(본문 폭은 모든 페이지가 `max-w-5xl`)과 `PageHeader`(제목·설명). 페이지에서 `<main className="min-h-screen …">`을 직접 쓰지 않는다 |
| 면 | 캔버스는 옅은 회색(`bg-background`), 그 위에 흰 카드: `ui/card.tsx`의 `Card`(= `cardClass`, `rounded-xl border border-border bg-card`). 그림자 없음. 카드 안에 카드를 넣지 않고 `bg-card/50`·반투명 면을 쓰지 않는다(예외: 고정된 머리와 하단 바의 `bg-card/95 backdrop-blur-sm`) |
| 목록·표 | 행마다 카드를 만들지 않는다. 카드 한 장 안에 `divide-y divide-border/70` 행, 행은 `px-4 py-2.5`~`py-3.5`, `hover:bg-accent/60`. 표 머리는 `bg-muted/50 py-2 text-xs font-medium text-muted-foreground` |
| 구역 제목 | `ui/card.tsx`의 `SectionHeader`(`text-base font-semibold`, 오른쪽 '더 보기' 링크). 페이지 제목은 `PageHeader`(`text-xl sm:text-2xl font-bold`) |
| 빈 상태·안내 | `<Card><EmptyState>…</EmptyState></Card>`. 점선 테두리 상자를 쓰지 않는다 |
| 등락 색 | 상승 `text-up`, 하락 `text-down`(막대는 `bg-up`·`bg-down`). 부호로 고를 때는 `lib/format.ts`의 `toneClass`. `text-red-*`·`text-blue-*`를 등락에 직접 쓰지 않는다 |
| 강조색 | 브랜드 파랑 `primary` 하나. 주 버튼 `bg-primary text-primary-foreground`, 링크·선택된 메뉴 `text-primary`, 옅은 채움 `bg-primary/10`. `blue-*`·`violet-*` 클래스를 직접 쓰지 않는다. 필터 칩(`RankingTabs`)의 선택은 `bg-foreground text-background`, 구역 안 작은 전환은 `bg-muted p-0.5` 안의 `bg-card shadow-xs` 조각 |
| 아바타 색 | 강조색 규약의 예외. `discussion/parts.tsx`의 `AVATAR_TONES`(옅은 바탕 여덟 가지)만 `sky-*`·`rose-*` 같은 색을 직접 쓴다. 다른 곳에서 가져다 쓰지 않는다 |
| 글자 | 본문 `text-sm`, 보조 `text-xs text-muted-foreground`, 숫자는 `tabular-nums`. 10px 이하 글자를 새로 만들지 않는다(최소 `text-[11px]`) |
| 둥글기 | 카드 `rounded-xl`, 버튼·입력 `rounded-lg`, 작은 배지 `rounded-md` |
| 버튼·입력 | 주 버튼 `h-9 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90`, 보조 버튼 `h-9 rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-accent`. 입력 `rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/25` |
| 폭에 따라 바뀌는 표 | 화면 폭이 아니라 칸 폭을 본다(`@container`, `@2xl:`). 사이드바가 폭을 240px 가져가고 홈은 표를 반쪽 칸에 놓는다. 본보기 `stock/RankingTable.tsx` |

## 지킬 것

- 스타일링: Tailwind v4 + shadcn/ui, `tailwind.config` 없음(CSS 우선, `app/globals.css`). 클래스는 `cn()`(`@/lib/utils`)으로 합친다. 다크 모드는 `<html class="dark">`이고 `ThemeProvider`(`theme-provider.tsx`)에 맡긴다. 직접 `classList`를 만지지 않는다.
- FOUC(테마 깜빡임) 방지는 `app/layout.tsx`의 `<head>` 인라인 스크립트 몫이다. `ThemeProvider`는 하이드레이션 뒤의 토글·저장만 한다. 스크립트가 `STORAGE_KEYS.THEME`을 주입하니 그 값을 바꾸지 않는다([lib 안내](../lib/CLAUDE.md)).
- `'use client'`는 필요한 가장 작은 컴포넌트에만 붙인다. 지시어가 없는 파일은 서버 페이지가 import하니 훅·이벤트 핸들러를 넣지 않는다(폴더마다의 목록은 그 폴더 안내에 있다. 여기 몫은 `ui/card.tsx`, `ui/pagination.tsx`, `search/SearchForm.tsx`). `ui/pagination.tsx`의 `onPageChange`는 클라이언트 컴포넌트가 넘길 때만 쓴다(서버 페이지는 `hrefFor`).
- **긴 목록은 무한 스크롤이 아니라 쪽 번호로 나눈다**(`ui/pagination.tsx`). 2026-12-04 사용자: "무한 스크롤 말고 페이징 처리는 어때?". 주소가 있는 목록(토론 게시판, 테마)은 쪽 번호를 쿼리(`?page=`)에 두고 링크로, 탭 안의 목록(종목 토론방)은 상태로 두고 버튼으로 옮긴다. 무한 스크롤 훅(`useInfiniteScroll`)은 지웠다.
- 새 낙관적 업데이트는 실패하면 되돌린다. 지금 있는 것(차트 메모, 좋아요·싫어요, 글·댓글 삭제)은 화면을 먼저 바꾸고 응답 `error`를 보지 않는다([stock](stock/CLAUDE.md), [discussion](discussion/CLAUDE.md) 안내).
- Supabase Realtime 구독은 `useEffect` cleanup에서 `supabase.removeChannel(channel)`로 푼다.
- 한 컴포넌트 파일이 커지면 표시 전용 하위 컴포넌트는 같은 폴더의 새 파일로, 상태·effect 묶음은 `src/hooks/`로, 순수 계산은 `src/lib/`(테스트와 함께)로 뺀다. 새 파일은 그 폴더 안내의 `## 파일` 표에 올린다.
- 쓰지 않는 shadcn 부품을 남겨 두지 않는다(2026-12-05 정리 때 import하는 곳이 없던 `ui/button.tsx`를 지웠다). 버튼은 '디자인 규약'의 클래스를 쓴다.

## 파일

하위 폴더 `stock/`·`chart/`·`discussion/`·`market/`·`layout/`의 파일 표는 각자의 안내에 있다. 파일을 더하거나 지우면 그 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

| 파일 | 내용 |
| --- | --- |
| `theme-provider.tsx` | `ThemeProvider`·`useTheme`. `<html>`에 `light`·`dark` 클래스, 선택은 localStorage |

### `search/`

| 파일 | 내용 |
| --- | --- |
| `SearchForm.tsx` | `/search?q=` 검색 폼 |

### `ui/`

| 파일 | 내용 |
| --- | --- |
| `card.tsx` | `Card`(`cardClass`), 구역 제목 `SectionHeader`, 빈 상태 `EmptyState` |
| `pagination.tsx` | 쪽 번호 줄 `Pagination`(링크 `hrefFor` 또는 버튼 `onPageChange`). 쪽이 하나면 그리지 않는다 |
