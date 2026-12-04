# `src/components/` 화면 부품

위: [src 입구](../CLAUDE.md) → [저장소 규칙](../../CLAUDE.md). 위 문서의 규칙은 여기서 되풀이하지 않는다.

## 이 폴더

| 하위 | 맡는 일 |
| --- | --- |
| `layout/` | 앱 쉘: 헤더, 사이드바, 모바일 하단바, 꼬리말, 페이지 틀(`PageShell`), Query Provider |
| `market/` | 시장 지수·지표·뉴스: 헤더 지수 띠, 홈 지수 구역, 지수 페이지 본문·차트, 시장지표 표·타일, 홈 랭킹 전환 카드, 업종·테마 상위, 주요 뉴스 목록 |
| `stock/` | 종목 상세(차트 영역, 투자 정보 패널, 여덟 탭, 호가, 재무, 리서치, 동일업종 비교), 랭킹 표(종목·업종·테마), 검색창(자동완성), 즐겨찾기, 최근 본 종목 기록 |
| `chart/` | `CandleChart` 하나(`lightweight-charts` 래퍼) |
| `discussion/` | 토론 게시판, 종목 토론방, 피드, 댓글, 좋아요·싫어요, 공용 부품(`parts.tsx`) |
| `search/` | `/search` 검색 폼 |
| `ui/` | 공용 면·제목(`card.tsx`), shadcn `button.tsx`(import하는 곳 없음) |
| `theme-provider.tsx` | 테마 Provider와 `useTheme` |

화면만 맡는다. 조회·계산은 `src/lib/`, 전역 상태는 `src/contexts/`, 훅은 `src/hooks/`, 라우트·API는 `src/app/`. 큰 파일(`CandleChart.tsx` 795줄, `StockChartSection.tsx` 625줄, `DiscussionSection.tsx` 435줄, `CommentSection.tsx` 350줄, `LeftNav.tsx` 320줄)은 통째로 읽지 말고 `python3 docs/outline.py <파일>`로 범위를 본다.

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 종목 상세 탭(기업정보·재무·시세·토론방·뉴스·공시·리서치·수급현황) 추가·순서 | `stock/StockDetailTabs.tsx` `TABS`, `TabId` | 기본 탭은 토론방. 모바일은 탭 줄이 가로로 밀린다 |
| 시세·수급·뉴스·공시·리서치 탭 데이터 | `stock/QuoteSection.tsx` 등 다섯 파일 → `useStockTabData.ts` `useStockTabData` | `/api/stocks/[code]/{quote,flow,news,disclosures,research}` → `lib/naver.ts` |
| 기업정보 탭, 탭 공용 표시 | `stock/CompanyInfoSection.tsx`(자체 `fetch`), `stock/TabStatus.tsx` `toneClass`, `signed` | `/api/stocks/[code]/company-info` |
| 재무 탭(연간·분기 막대와 표) | `stock/FinanceSection.tsx` `PERIODS`, `BAR_SERIES`, `ResultChart`, `FinanceTable`(자체 `fetch`) | `/api/stocks/[code]/finance?period=`, `lib/stock-finance.ts` |
| 리서치 탭(증권사 리포트 목록, 원문은 네이버 모바일 증권) | `stock/ResearchSection.tsx` `ResearchSection` | `/api/stocks/[code]/research`, `lib/stock-finance.ts` `researchUrl` |
| 투자 정보 패널(차트 아래: 오늘·52주 범위 막대, 컨센서스 목표주가·투자의견, 핵심 지표) | `stock/StockSummaryPanel.tsx` `StockSummaryPanel`, `RangeBar`, `ConsensusBlock`, `buildMetrics`, `StockSummarySkeleton` | `hooks/useStockSummary.ts` `useStockSummary`, `lib/stock-summary.ts`. 스켈레톤은 `app/stocks/[code]/loading.tsx`도 쓴다 |
| 호가(시세 탭 왼쪽 5단계), 일별 시세와의 배치 | `stock/OrderBook.tsx` `OrderBook`, `stock/QuoteSection.tsx` `QuoteSection`, `DailyQuotes` | `hooks/useStockSummary.ts` `useOrderBook`. 칸이 넓으면(`@4xl`) 호가가 왼쪽 |
| 동일업종 비교(기업정보 탭 맨 아래) | `stock/PeerCompare.tsx` `PeerCompare`, `withSelf` | 요약 패널과 같은 `useStockSummary` 쿼리 |
| 차트 데이터(거래소, 일·주·월봉) | `stock/StockChartSection.tsx` `EXCHANGES`, `CANDLE_TYPES`, `fetchCandles`, `mergeCandles`, `candles` | `lib/indicators.ts` `aggregateCandles` |
| 오늘 봉 | `stock/StockChartSection.tsx` `allCandlesWithToday`, `isLiveCandle` | `hooks/useTodayCandle.ts` `useTodayCandle`, `isMarketOpen` |
| 이평선·BB·RSI·OBV·거래량·공매도·신용·툴팁 설정 | `stock/StockChartSection.tsx` `DEFAULT_INDICATORS`, `loadIndicators`, `toggleMA`, `toggleFlag` | `STORAGE_KEYS.INDICATORS`. 저장된 옛 설정은 `DEFAULT_INDICATORS`와 병합 |
| 공매도·신용잔고 패널 데이터 | `stock/StockChartSection.tsx` `shortRows`, `creditRows`, `shortPoints`, `creditPoints` | `short_sales`, `credit_balances` 테이블(패널이 켜졌을 때만 종목별로 읽음), `lib/short-credit.ts` `alignShortSales`, `alignCreditBalances` |
| 차트 그리기(패널 높이, 색, 툴팁, 패널 legend) | `chart/CandleChart.tsx` `IndicatorOptions`, `PANE_KEYS`, `SUB_PANES`, `saveSubHeights`, `shortLegend`, `creditLegend`, `loadPaneH`, `CHART_COLORS`, `MA_COLORS`, `lineVal`, `overlayRef`, `maKey` | `StockChartSection`에도 `MA_COLORS`가 또 있다 |
| 차트 모바일 제스처(핀치 차단, 패널 롱프레스 드래그) | `chart/CandleChart.tsx` `blockPinch`, `getSepYs`, `onSepStart`, `onSepMove`, `onSepEnd` | |
| 차트 메모(모달, 저장·삭제) | `stock/StockChartSection.tsx` `handleDateClick`, `saveMemo`, `deleteMemo`, `memoRecord`, `selectedDate` | `chart_memos` 테이블. 날짜는 `CandleChart`의 `hoveredDateRef` |
| 토론방(작성, 쪽 번호, 실시간) | `discussion/DiscussionSection.tsx` `POST_SELECT`, `goToPage`, `pageState`, `newCount`, `handleSubmit`, `handleDelete` | `PAGE_SIZE.ROOM`, 채널 `room:<roomId>` |
| 글 좋아요·싫어요 | `discussion/DiscussionSection.tsx` `handleLike`, `handleDislike`, `discussion/PostLikeButtons.tsx` `PostLikeButtons` | `lib/post-reactions.ts`, 채널 `post-detail:<postId>` |
| 댓글·답글(1단계, 멘션) | `discussion/CommentSection.tsx` `SELECT_COLS`, `normalize`, `handleSubmit`, `startReply`, `CommentItem` | 채널 `comments:<postId>` |
| 토론 피드(검색어·정렬·종목 거르기) | `discussion/DiscussionFeed.tsx` `requestKey`, `Loaded`, `FeedSort`, `discussion/PostCard.tsx` `PostCard`, `PostList`, `PostListSkeleton`, `POST_CARD_SELECT` | `PAGE_SIZE.DEFAULT`. 쪽 번호(`page`·`hrefForPage`)와 전체 건수(`count: 'exact'`) |
| 토론 게시판(글쓰기 입구, 정렬·범위 전환, 옆 단) | `discussion/DiscussionBoard.tsx` `SORTS`, `SCOPES`, `Segmented`, `HotStock` | `app/discussions/page.tsx`가 `hotStocks`를 넘긴다 |
| 게시판 글쓰기(종목 고르기 → 등록) | `discussion/PostComposer.tsx` `handleSubmit`, `pick`, `QUICK_PICKS`, `MAX_LENGTH` | `discussion_rooms`(공식방), `posts`. `hooks/useStockSuggestions.ts` |
| 토론 공용 부품(아바타, 작성자 줄, 종목 칩, 반응 수) | `discussion/parts.tsx` `Avatar`, `AuthorLine`, `ProBadge`, `StockChip`, `PostStats`, `AVATAR_TONES` | `lib/discussion.ts` `avatarInitial`, `hashIndex` |
| 글 상세의 종목 맥락 카드 | `discussion/PostStockContext.tsx` `PostStockContext` | `hooks/useStockSummary.ts` |
| 랭킹 표와 탭 | `stock/RankingTable.tsx` `RankingTableRow`, `stock/RankingTabs.tsx` `RankingTabs` | 행은 `lib/rankings.ts`, 실시간 목록은 `lib/naver-stocks.ts` `liveToRankingRows` |
| 검색 입력(종목 자동완성)·폼 | `stock/StockSearch.tsx` `StockSearch`, `search/SearchForm.tsx`, `discussion/DiscussionSearchForm.tsx` | 자동완성은 `lib/recent-stocks.ts` `rankStockSuggestions`, `LIMITS.SEARCH_SUGGESTIONS`. Enter는 `/search?q=`, `/discussions?q=` |
| 최근 본 종목(기록, 사이드바 목록) | `stock/RecentStockTracker.tsx`, `layout/LeftNav.tsx` | `hooks/useRecentStocks.ts`, `STORAGE_KEYS.RECENT_STOCKS`, `LIMITS.RECENT_STOCKS` |
| 앱 쉘(헤더, 사이드바, 하단바, 꼬리말) | `layout/AppHeader.tsx` `Brand`, `AccountButton`, `MobileMarketStatus`, `layout/LeftNav.tsx` `navGroups`, `activeNavHref`, `themeOptions`, `layout/BottomBar.tsx` `keyboardOffset`, `layout/SiteFooter.tsx` | 배치는 `app/layout.tsx`. 계정은 데스크톱은 헤더, 모바일은 드로어. 메뉴는 홈·지수·시장지표·랭킹(하위: 거래량·유동물량 대비·등락률·업종·테마·토론 핫·가치·시총)·뉴스·토론방이고 '섹터'는 뺐다. 즐겨찾기 아래에 '최근 본 종목' |
| 페이지 틀·카드·구역 제목 | `layout/PageShell.tsx` `PageShell`, `PageHeader`, `ui/card.tsx` `Card`, `cardClass`, `SectionHeader`, `EmptyState` | '디자인 규약' |
| 쪽 번호 줄 | `ui/pagination.tsx` `Pagination`, `CELL` | `lib/pagination.ts` `paginationItems`, `totalPagesOf`, `parsePage`. 쓰는 곳 `DiscussionFeed`, `DiscussionSection`, `app/themes/page.tsx` |
| 헤더 지수 띠(코스피·코스닥) | `market/IndexTicker.tsx` `TICKER_CODES` | `hooks/useMarketOverview.ts`, `/api/market/indices` |
| 홈 시장지표 줄(타일), 시장지표 페이지 본문 | `market/IndicatorStrip.tsx` `IndicatorStrip`, `IndicatorTile`, `IndicatorTiles`, `market/IndicatorBoard.tsx` `IndicatorBoard`, `GroupTable`, `IndicatorRow` | `hooks/useMarketIndicators.ts`, `lib/market-indicators.ts` |
| 홈 오늘의 랭킹 전환 카드 | `market/RankingTabsCard.tsx` `RankingTabsCard` | 서버가 읽은 값을 props로 받는다(`app/page.tsx`) |
| 홈 시장 지수 구역(큰 카드 둘 + 타일 줄) | `market/MarketBoard.tsx` `MAIN_CODES`, `IndexCard`, `MarketBoardSkeleton`, `market/Sparkline.tsx`, `market/parts.tsx` `BreadthBar`, `InvestorFlows`, `QuoteTiles`, `MarketStatus` | `lib/market-index.ts`. 타일 줄에 환율은 없다(시장지표 줄에 있다) |
| 지수 페이지 본문·차트 | `market/IndexDashboard.tsx` `IndexSelector`, `QuoteSummary`, `InvestorBars`, `market/IndexChart.tsx` `INDICATORS`, `withLive`, `fetchCandles` | `/api/market/indices/[code]/candles`, `chart/CandleChart.tsx`(종목 차트와 같은 것) |
| 홈 토론 구역(관심 종목·전체 전환) | `discussion/HomeDiscussion.tsx` `PREVIEW_COUNT`, `TABS` | `DiscussionFeed`의 `limit` |
| 관심 종목 시세 카드 | `stock/FavoriteStockPrices.tsx` `fetchDbPrices`, `fetchLivePrices`, `POLL_MS` | `/api/stock/today?codes=` |

## 디자인 규약

2026-12-04 전면 개편 때 정했다(사용자: "정돈된 느낌으로 전반적으로 개편"). 새 화면도 이 틀을 쓴다. 토큰은 `app/globals.css`.

| 무엇 | 이렇게 |
| --- | --- |
| 페이지 틀 | `layout/PageShell.tsx`의 `PageShell`(본문 폭은 모든 페이지가 `max-w-5xl`)과 `PageHeader`(제목·설명). 페이지에서 `<main className="min-h-screen …">`을 직접 쓰지 않는다 |
| 면 | 캔버스는 옅은 회색(`bg-background`), 그 위에 흰 카드: `ui/card.tsx`의 `Card`(= `cardClass`, `rounded-xl border border-border bg-card`). 그림자 없음. 카드 안에 카드를 넣지 않고 `bg-card/50`·반투명 면을 쓰지 않는다 |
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

- **차트 패널 높이는 드래그를 끝낼 때만 저장한다**(`CandleChart`의 `saveSubHeights`: 모바일 `onSepEnd`, 데스크톱 `mouseup`). 2026-11-23까지는 effect cleanup에서도 저장했는데, 공매도·신용 패널을 켜면 데이터 도착으로 차트가 곧바로 다시 만들어지면서 레이아웃 전 높이(30px 안팎)가 저장돼 패널이 납작해졌다. `loadPaneH`는 50 미만 값을 버린다.
- 토론방 실시간(`DiscussionSection`): 채널 `room:<roomId>`가 `posts`의 INSERT·UPDATE·DELETE를 듣고 로컬 `posts`에 증분 반영한다(리페치 없음). INSERT는 새 id로 `POST_SELECT`를 한 번 조회해 (1쪽이면) 앞에 붙이고, UPDATE는 세 카운트만, DELETE는 id로 거른다(필터 없이 구독). 내 글도 INSERT 이벤트로 받으니 Realtime이 끊기면 안 보인다. 댓글은 `insert().select()`로 바로 넣고 id로 중복을 막는다.
- 구독은 `useEffect` cleanup에서 `supabase.removeChannel(channel)`로 푼다(세 곳 모두). 새 구독도 같이 한다. 빠지면 채널이 쌓인다.
- 차트 흐름: `StockChartSection`이 `candles` 테이블 일봉을 읽는다. `통합`은 KRX·NXT를 `mergeCandles`로 합치고(KRX 날짜 기준, 거래량 합, 시가·종가는 KRX), `KRX`는 그대로 쓴다. NXT 버튼은 `disabled`('준비 중')다. 오늘 봉을 얹고 `aggregateCandles`로 주·월봉을 만들어 `CandleChart`에 넘긴다.
- `CandleChart`는 `dynamic(..., { ssr: false })`로 부른다. 마운트 뒤 `clientHeight`·`window`·localStorage를 읽는 effect에서 `createChart`를 하기 때문이다(이유 주석은 없다). 자리표시자 높이를 `CandleChart` 래퍼(`h-[450px] md:h-[590px]`)와 맞춘다.
- `CandleChart` effect 하나는 `candles`·`isDark`·거래량·RSI·OBV·공매도·신용(토글과 점 배열)이 바뀌면 차트를 지우고 다시 만든다(범위는 최근 60봉으로 돌아간다). 다른 하나는 MA·BB만 바꾼다. 그래서 `onDateClick`·`memos`는 `onDateClickRef`·`memosRef`로 읽는다. 핸들러에서 새 prop을 쓰려면 같은 식으로 ref를 거친다. 장중 `useTodayCandle`이 30초마다 새 객체를 줘서 그때마다 다시 만들어질 것으로 읽힌다(실행 확인 못 함).
- 낙관적 업데이트는 되돌리지 않는다. 메모(`saveMemo`, `deleteMemo`), 좋아요·싫어요, 글·댓글 삭제는 화면을 먼저 바꾸고 응답 `error`를 보지 않는다. 새 낙관적 업데이트는 실패하면 되돌린다. 좋아요·싫어요 규칙(배타, 본인 글 막기)이 `DiscussionSection`과 `PostLikeButtons`에 따로 있어 한쪽을 고치면 다른 쪽도 본다.
- 스타일링: Tailwind v4 + shadcn/ui, `tailwind.config` 없음(CSS 우선, `app/globals.css`). 클래스는 `cn()`(`@/lib/utils`)으로 합친다. 다크 모드는 `<html class="dark">`이고 `ThemeProvider`(`theme-provider.tsx`)에 맡긴다. 직접 `classList`를 만지지 않는다.
- FOUC(테마 깜빡임) 방지는 `app/layout.tsx`의 `<head>` 인라인 스크립트 몫이다. `ThemeProvider`는 하이드레이션 뒤의 토글·저장만 한다. 스크립트가 `STORAGE_KEYS.THEME`을 주입하니 그 값을 바꾸지 않는다([lib 안내](../lib/CLAUDE.md)).
- `'use client'`는 필요한 가장 작은 컴포넌트에만 붙인다. 지시어가 없는 `RankingTable`, `RankingTabs`, `GroupRankingTable`, `MarketNewsList`, `GroupTopCard`, `PostCard`, `SearchForm`, `DiscussionSearchForm`, `TabStatus`, `layout/PageShell.tsx`, `layout/SiteFooter.tsx`, `market/parts.tsx`, `market/Sparkline.tsx`, `ui/card.tsx`, `ui/button.tsx`는 서버 페이지가 import하니 훅·이벤트 핸들러를 넣지 않는다.
- `StockChartSection`의 지표 설정은 마운트 뒤 effect에서 읽고(`initialized`) 읽기 전에는 저장하지 않는다. 첫 렌더에서 localStorage를 읽으면 하이드레이션이 어긋난다.
- 높이·폭 약속: `AppHeader`(데스크톱) `h-14` = `LeftNav` `sm:top-14`, `AppHeader`의 브랜드 칸 `w-60` = `LeftNav` `sm:w-60`, `BottomBar`의 전체 높이 = `<body>`의 아래 패딩 = `--bottom-bar-height`(`app/globals.css`: 위 여백 8px + 입력 줄 48px + `--bottom-bar-pad`. `--bottom-bar-pad`는 홈 인디케이터만큼, 없어도 16px).
- **메뉴는 묶음으로 둔다**(`LeftNav`의 `navGroups`: 홈 / 시장 / 랭킹 / 커뮤니티, 그 아래 관심 종목·최근 본 종목). 2026-12-04 사용자: "메뉴가 전반적으로 구조가 잘 잡힌 모양새가 아니야". 전에는 홈·지수·시장지표·랭킹(하위에 업종·테마·토론 핫까지)·뉴스·토론방이 한 줄로 섞여 있었다. 새 페이지는 맞는 묶음에 넣고, 하위 메뉴(들여쓰기)를 다시 만들지 않는다. 선택 표시는 `activeNavHref`가 가장 긴 경로 하나만 고른다.
- **긴 목록은 무한 스크롤이 아니라 쪽 번호로 나눈다**(`ui/pagination.tsx`). 2026-12-04 사용자: "무한 스크롤 말고 페이징 처리는 어때?". 주소가 있는 목록(토론 게시판, 테마)은 쪽 번호를 쿼리(`?page=`)에 두고 링크로, 탭 안의 목록(종목 토론방)은 상태로 두고 버튼으로 옮긴다. 무한 스크롤 훅(`useInfiniteScroll`)은 지웠다.
- 토론방(`DiscussionSection`)의 실시간 INSERT는 1쪽을 볼 때만 목록 앞에 붙이고(쪽 크기를 넘는 끝은 잘라 낸다), 다른 쪽에서는 `newCount`만 올려 '새 글 n개 보기'로 알린다. 실시간 콜백은 `pageRef`·`postsRef`로 지금 쪽과 목록을 읽는다(구독은 방마다 한 번).
- **토론 화면은 `discussion/parts.tsx`의 부품으로 맞춘다**(아바타 + 작성자 줄 → 본문 → 반응). 글 목록·토론방·댓글·글 상세가 같은 모양이어야 한다. 프로필 사진이 없어 아바타는 닉네임 첫 글자와 해시로 고른 색이다(같은 닉네임은 늘 같은 색).
- 데스크톱 헤더는 스크롤해도 늘 보인다(2026-12-04까지는 아래로 스크롤하면 숨었고 그때마다 사이드바가 위아래로 움직였다). 스크롤로 숨는 것은 모바일 `BottomBar`뿐이다. 모바일 머리는 고정하지 않아 스크롤과 함께 올라간다. 모바일 머리는 두 줄이다(위: 브랜드와 장 상태, 아래: 가로로 미는 지수 띠). 한 줄에 브랜드와 지수 둘을 같이 두면 실기기(2026-12-04, 사용자 화면)에서 폭이 모자라 '코스피' 글자가 잘렸고 상태 표시줄에 바짝 붙어 보였다. 맨 위는 20px에 `env(safe-area-inset-top)`을 더해 비워 둔다: iOS가 상태 표시줄 아래로 화면 위쪽을 흐리게 덮어, 머리를 바로 붙이면 브랜드가 희미하게 보인다(사용자: "상단이 너무 위에 딱 달라붙어서 ios 상단 처리 때문에 희미하게 보이는건 여전해"). 모바일에서 화면 위·아래 끝에 내용을 바짝 붙이지 않는다. 모바일 머리의 두 줄 사이에는 선을 긋지 않는다(사용자: "상단에 구분선 이상한데?").
- 화면 위 끝에 닿는 `fixed` 요소에 반투명 검정 배경을 주지 않는다. 모바일 드로어의 어두운 배경은 덮개의 `bg-black/50`이 아니라 사이드바의 큰 그림자(`shadow-[0_0_0_100vmax_…]`)로 낸다. iOS 사파리가 위 끝의 고정 요소 색을 상태 표시줄 색으로 가져가 상태 표시줄이 회색 띠가 된 것으로 보았다(2026-12-04 사용자 화면의 띠 색이 흰 바탕 위 검정 50%와 같았다. 추정이고 실기기에서 원인을 확인하지는 못했다).
- `CandleChart`는 종목(`StockChartSection`)과 지수(`market/IndexChart`)가 같이 쓴다. 지수에는 메모·공매도·신용잔고가 없으니 그 props 없이도 깨지지 않게 둔다. `IndexChart`의 `INDICATORS`는 모듈 상수다(렌더마다 새 객체면 차트가 다시 만들어진다).

## 파일

파일 표는 [FILES.md](FILES.md)에 있다(이 안내가 길어져 뺐다. 저절로 읽히지 않으니 `grep -n '낱말' FILES.md`로 찾는다). 파일을 더하거나 지우면 그 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.
