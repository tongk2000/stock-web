# `src/components/stock/` 종목 상세·랭킹 표·검색창

위: [components 안내](../CLAUDE.md) → [src 입구](../../CLAUDE.md) → [저장소 규칙](../../../CLAUDE.md). 디자인 규약과 여러 폴더에 걸친 규칙은 components 안내에 있다. 여기서 되풀이하지 않는다.

## 이 폴더

종목 하나를 보이는 부품과, 종목 목록을 보이는 부품이다.

| 묶음 | 파일 | 부르는 곳 |
| --- | --- | --- |
| 종목 상세 위쪽: 차트 영역 | `StockChartSection` → `ChartToolbar`, `ChartMemoModal`, [chart](../chart/CLAUDE.md)의 `CandleChart` | `app/stocks/[code]/page.tsx` |
| 종목 상세 가운데: 투자 정보 | `StockSummaryPanel` | 같은 페이지, `loading.tsx`(스켈레톤) |
| 종목 상세 아래: 여덟 탭 | `StockDetailTabs` → `CompanyInfoSection`(+`PeerCompare`), `FinanceSection`, `QuoteSection`(+`OrderBook`), 토론방([discussion](../discussion/CLAUDE.md)), `NewsSection`, `DisclosureSection`, `ResearchSection`, `FlowSection` | 같은 페이지 |
| 랭킹 표 | `RankingTable`, `RankingTabs`, `GroupRankingTable` | `app/rankings/**`, `app/industries/**`, `app/themes` |
| 검색창·즐겨찾기·최근 본 종목 | `StockSearch`, `FavoriteButton`, `FavoriteStockPrices`, `RecentStockTracker` | 머리·하단 바, 종목 상세, 홈 |

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 종목 상세 탭(기업정보·재무·시세·토론방·뉴스·공시·리서치·수급현황) 추가·순서 | `StockDetailTabs.tsx` `TABS`, `TabId` | 기본 탭은 토론방. 모바일은 탭 줄이 가로로 밀린다 |
| 시세·수급·뉴스·공시·리서치 탭 데이터 | `QuoteSection.tsx` 등 다섯 파일 → `useStockTabData.ts` `useStockTabData` | `/api/stocks/[code]/{quote,flow,news,disclosures,research}` → `lib/naver.ts` |
| 기업정보 탭, 탭 공용 표시 | `CompanyInfoSection.tsx`(자체 `fetch`), `TabStatus.tsx` `toneClass`, `signed` | `/api/stocks/[code]/company-info` |
| 재무 탭(연간·분기 막대와 표) | `FinanceSection.tsx` `PERIODS`, `BAR_SERIES`, `ResultChart`, `FinanceTable`(자체 `fetch`) | `/api/stocks/[code]/finance?period=`, `lib/stock-finance.ts` |
| 리서치 탭(증권사 리포트 목록, 원문은 네이버 모바일 증권) | `ResearchSection.tsx` `ResearchSection` | `/api/stocks/[code]/research`, `lib/stock-finance.ts` `researchUrl` |
| 투자 정보 패널(차트 아래: 오늘·52주 범위 막대, 컨센서스 목표주가·투자의견, 핵심 지표) | `StockSummaryPanel.tsx` `StockSummaryPanel`, `RangeBar`, `ConsensusBlock`, `buildMetrics`, `StockSummarySkeleton` | `hooks/useStockSummary.ts` `useStockSummary`, `lib/stock-summary.ts`. 스켈레톤은 `app/stocks/[code]/loading.tsx`도 쓴다 |
| 호가(시세 탭 왼쪽 5단계), 일별 시세와의 배치 | `OrderBook.tsx` `OrderBook`, `QuoteSection.tsx` `QuoteSection`, `DailyQuotes` | `hooks/useStockSummary.ts` `useOrderBook`. 칸이 넓으면(`@4xl`) 호가가 왼쪽 |
| 동일업종 비교(기업정보 탭 맨 아래) | `PeerCompare.tsx` `PeerCompare`, `withSelf` | 요약 패널과 같은 `useStockSummary` 쿼리 |
| 차트 데이터(거래소, 일·주·월봉) | `StockChartSection.tsx` `fetchCandles`, `candles`, `ChartToolbar.tsx` `EXCHANGES`, `CANDLE_TYPES`, `candles.ts` `mergeCandles` | `lib/indicators.ts` `aggregateCandles` |
| 오늘 봉 | `StockChartSection.tsx` `allCandlesWithToday`, `isLiveCandle` | `hooks/useTodayCandle.ts` `useTodayCandle`, `isMarketOpen` |
| 이평선·BB·RSI·OBV·거래량·공매도·신용·툴팁 설정(상태와 저장) | `StockChartSection.tsx` `DEFAULT_INDICATORS`, `loadIndicators`, `toggleMA`, `toggleFlag`, `stored-settings.ts` `mergeStoredSettings` | `STORAGE_KEYS.INDICATORS`. 저장된 옛 설정은 `DEFAULT_INDICATORS`와 병합 |
| 차트 도구 줄(거래소·봉 전환, 지표 설정 버튼과 패널) | `ChartToolbar.tsx` `ChartToolbar`, `ToggleBtn`, `segItemClass` | 이평선 토글의 색은 `chart/chart-constants.ts`의 `MA_SOLID`(차트 선과 같은 표) |
| 공매도·신용잔고 패널 데이터 | `useShortCreditRows.ts` `useShortCreditRows`, `shortRows`, `creditRows`, `shortPoints`, `creditPoints` | `short_sales`, `credit_balances` 테이블(패널이 켜졌을 때만 종목별로 읽음), `lib/short-credit.ts` `alignShortSales`, `alignCreditBalances` |
| 차트 메모(모달, 저장·삭제) | `StockChartSection.tsx` `handleDateClick`, `useChartMemos.ts` `useChartMemos`, `saveMemo`, `deleteMemo`, `memoRecord`, `selectedDate`, `ChartMemoModal.tsx` `ChartMemoModal` | `chart_memos` 테이블. 날짜는 `CandleChart`가 `onDateClick`으로 넘긴다 |
| 랭킹 표와 탭 | `RankingTable.tsx` `RankingTableRow`, `RankingTabs.tsx` `RankingTabs`, `GroupRankingTable.tsx` `GroupRankingTable` | 행은 `lib/rankings.ts`, 실시간 목록은 `lib/naver-stocks.ts` `liveToRankingRows` |
| 검색 입력(종목 자동완성) | `StockSearch.tsx` `StockSearch` | 후보는 `hooks/useStockSuggestions.ts`(`LIMITS.SEARCH_SUGGESTIONS`개, 순서는 `lib/recent-stocks.ts` `rankStockSuggestions`). Enter는 `/search?q=` |
| 최근 본 종목 기록 | `RecentStockTracker.tsx` | `hooks/useRecentStocks.ts`, `STORAGE_KEYS.RECENT_STOCKS`, `LIMITS.RECENT_STOCKS`. 목록은 `layout/LeftNav.tsx` |
| 관심 종목 시세 카드, 즐겨찾기 버튼 | `FavoriteStockPrices.tsx` `fetchDbPrices`, `fetchLivePrices`, `POLL_MS`, `FavoriteButton.tsx` `FavoriteButton` | `/api/stock/today?codes=`, `contexts/FavoritesContext.tsx` |
| 관심 종목 드래그 정렬(홈 카드·사이드바) | `FavoriteSortable.tsx` `FavoriteSortable`, `handleDragStart`, `handleDragEnd`, `justDragged`, `draggingClass`, `KEYBOARD_CODES` | 저장은 `contexts/FavoritesContext.tsx` `reorderFavorites`. 쓰는 곳 `FavoriteStockPrices`, `layout/LeftNav.tsx`. 놓은 직후 클릭은 막는다(카드가 링크) |

## 지킬 것

- 차트 흐름: `StockChartSection`이 `candles` 테이블 일봉을 읽는다. `통합`은 KRX·NXT를 `mergeCandles`(`lib/candles.ts`)로 합치고(KRX 날짜 기준, 거래량 합, 시가·종가는 KRX), `KRX`는 그대로 쓴다. NXT 버튼은 `disabled`('준비 중')다. 오늘 봉을 얹고 `aggregateCandles`로 주·월봉을 만들어 `CandleChart`에 넘긴다.
- `CandleChart`는 `dynamic(..., { ssr: false })`로 부르고 자리표시자 높이를 차트 래퍼와 맞춘다. `CandleChart`에 넘기는 props가 바뀌면 차트가 다시 만들어질 수 있다([chart 안내](../chart/CLAUDE.md)의 '지킬 것').
- `StockChartSection`의 지표 설정은 마운트 뒤 effect에서 읽고(`initialized`) 읽기 전에는 저장하지 않는다. 첫 렌더에서 localStorage를 읽으면 하이드레이션이 어긋난다.
- **`StockChartSection`의 effect 순서를 지킨다**: 유저 ID 확인(`useChartMemos`) → 지표 복원 → 메모 불러오기 → 지표 저장 → 캔들 fetch → 공매도 → 신용(`useShortCreditRows`). 2026-12-05에 나눌 때 이 순서 그대로 두었다.
- **지표 복원·캔들 fetch·메모 불러오기 effect는 훅으로 떼지 않았다.** 떼면 `react-hooks/set-state-in-effect` 오류가 새로 난다(effect 안에서 바로 `setState`). 지금 이 파일에서 그 규칙이 조용한 것은 `handleDateClick` 위의 `eslint-disable-next-line react-hooks/exhaustive-deps` 주석 때문에 React Compiler 린트가 컴포넌트를 통째로 건너뛰어서다(2026-12-05 서브에이전트가 시험 파일로 확인). 그 주석을 지우거나 이 effect들을 옮기려면 effect 구조를 먼저 다시 정해야 한다([아직 정하지 않은 것](../../../docs/decisions.md#아직-정하지-않은-것)의 린트 줄).
- 메모(`saveMemo`, `deleteMemo`)는 화면을 먼저 바꾸고 응답 `error`를 보지 않는다(되돌리기가 없다. 새 낙관적 업데이트는 실패하면 되돌린다). 캔들 fetch와 메모 불러오기에는 취소 처리가 없어, 종목을 빠르게 바꾸면 늦게 온 옛 응답이 덮을 수 있다(코드로만 읽음).
- `RankingTable.tsx`, `RankingTabs.tsx`, `GroupRankingTable.tsx`, `TabStatus.tsx`는 `'use client'`가 없고 서버 페이지가 import한다. 훅·이벤트 핸들러를 넣지 않는다.
- 폭에 따라 바뀌는 표는 화면 폭이 아니라 칸 폭을 본다(`@container`). 본보기 `RankingTable.tsx`.

## 파일

파일을 더하거나 지우면 이 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

| 파일 | 내용 |
| --- | --- |
| `ChartMemoModal.tsx` | 차트 메모 모달: 캔들(날짜)을 누르면 열리고 메모를 쓰고 저장·삭제한다 |
| `ChartToolbar.tsx` | 차트 카드의 도구 줄(거래소·봉 타입 전환, 지표 설정 버튼)과 지표 설정 패널. `EXCHANGES`, `CANDLE_TYPES`, `ExchangeType` |
| `CompanyInfoSection.tsx` | 기업정보 탭 |
| `DisclosureSection.tsx` | 공시 탭 |
| `FavoriteButton.tsx` | 종목 즐겨찾기 토글(이름 있는 export) |
| `FavoriteSortable.tsx` | 관심 종목 드래그 정렬 틀(@dnd-kit: 마우스 6px, 터치 250ms 길게 누르기, 키보드 Space). 잡히면 떠오르는 모양(`draggingClass`), 한 번 잡힌 뒤의 클릭은 다음 누름까지 막는다. 홈 카드와 사이드바가 같이 쓴다 |
| `FavoriteStockPrices.tsx` | 홈 관심 종목 시세 카드(DB 일봉, 30초 폴링). 끌어서 순서 변경 |
| `FinanceSection.tsx` | 재무 탭: 연간/분기 전환, 매출액·영업이익·당기순이익 묶음 막대, 항목×기간 표(첫 열 고정). 자체 `fetch` |
| `FlowSection.tsx` | 수급현황 탭 |
| `GroupRankingTable.tsx` | 업종·테마 랭킹 표(`GroupRankingTable`: 순위·이름·종목 수·상승/하락·등락률), 행은 `${basePath}/${no}`로 링크. 서버 컴포넌트 |
| `NewsSection.tsx` | 뉴스 탭 |
| `OrderBook.tsx` | 시세 탭의 호가 카드(매도·매수 5단계, 잔량 막대, 총잔량). `useOrderBook`, 장중 15초, 지연 시세 안내 |
| `PeerCompare.tsx` | 기업정보 탭 맨 아래 동일업종 비교(`PeerCompare`): 같은 업종 종목과 지금 종목을 시가총액 순으로. `useStockSummary` |
| `QuoteSection.tsx` | 시세 탭: 호가(`OrderBook`)와 일별 시세(`DailyQuotes`, 최근 20영업일) |
| `RankingTable.tsx` | 랭킹 공용 표, 행 타입 `RankingTableRow`. 칸이 넓으면 보조 지표가 열이 된다(컨테이너 쿼리) |
| `RankingTabs.tsx` | `?tab=` 링크 탭 |
| `RecentStockTracker.tsx` | 종목 상세에서 그 종목을 '최근 본 종목'에 기록(`recordRecentStock`). 화면에는 아무것도 그리지 않는다 |
| `ResearchSection.tsx` | 리서치 탭: 증권사 리포트 목록(행 전체가 링크, 네이버 증권 원문을 새 탭) |
| `StockChartSection.tsx` | 차트 영역: 현재가 줄, 캔들 읽기(거래소·봉 타입·오늘 봉), 지표 설정 상태와 저장, 메모 불러오기. 도구 줄·메모 모달·메모 훅·공매도/신용 훅을 엮는다 |
| `StockDetailTabs.tsx` | 종목 상세 하단 탭 컨테이너(여덟 탭: 기업정보·재무·시세·토론방·뉴스·공시·리서치·수급현황) |
| `StockSearch.tsx` | 헤더·하단바 검색 입력. 종목 자동완성(`useStockSuggestions`, ↑↓·Enter·Esc), 고르지 않으면 `/search` |
| `StockSummaryPanel.tsx` | 종목 상세 차트 아래 '투자 정보' 카드(범위 막대, 컨센서스, 핵심 지표)와 `StockSummarySkeleton`. `useStockSummary` |
| `TabStatus.tsx` | 탭의 로딩·에러·빈 상태, `toneClass`, `signed` |
