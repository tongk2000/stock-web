# `src/hooks/` 클라이언트 훅

위: [src 입구](../CLAUDE.md) → [저장소 규칙](../../CLAUDE.md). 위 문서의 규칙은 여기서 되풀이하지 않는다.

## 이 폴더

여러 컴포넌트가 같이 쓰는 클라이언트 훅과, 큰 컴포넌트에서 떼어 낸 상태·effect 묶음이다. 전역 상태의 훅(`useAuth`, `useFavorites`, `useSidebar`)은 [contexts](../contexts/CLAUDE.md)에, `useTheme`은 `components/theme-provider.tsx`에 있다.

데이터를 읽는 방식은 둘이다.

- **TanStack Query**(`useQuery`): 같은 데이터를 여러 컴포넌트가 같은 쿼리 키로 나눠 쓸 때만. `useMarketOverview`, `useMarketIndicators`, `useStockSummary`·`useOrderBook`, 그리고 `components/market/IndexChart.tsx`.
- **`useEffect` + `fetch`/Supabase**: 나머지 전부.

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 시장 지수(코스피·코스닥 등)를 읽고 폴링한다 | `useMarketOverview.ts`의 `useMarketOverview` | `/api/market/indices`, 쿼리 키 `market-overview`. 쓰는 곳 `IndexTicker`, `MarketBoard`, `IndexDashboard`, `AppHeader`. 타입은 `lib/market-index.ts` |
| 시장지표(환율·금리·원자재·해외 지수)를 읽고 폴링한다 | `useMarketIndicators.ts`의 `useMarketIndicators` | `/api/market/indicators`, 쿼리 키 `market-indicators`, 1분. 쓰는 곳 `IndicatorBoard`, `IndicatorStrip`. 타입은 `lib/market-indicators.ts` |
| 종목 요약(투자 정보·동일업종)과 호가를 읽고 폴링한다 | `useStockSummary.ts`의 `useStockSummary`, `useOrderBook` | `/api/stocks/[code]/summary`·`orderbook`, 쿼리 키 `stock-summary`·`stock-orderbook`. 쓰는 곳 `StockSummaryPanel`, `PeerCompare`, `OrderBook`, `PostStockContext` |
| 종목 상세 탭이 API 데이터를 불러온다 | `useStockTabData.ts`의 `useStockTabData` | `/api/stocks/[code]/{quote,flow,news,disclosures,research}`, [app 안내](../app/CLAUDE.md). 재무·기업정보 탭은 자체 `fetch` |
| 오늘 캔들을 폴링한다, 장중 여부 | `useTodayCandle.ts`의 `useTodayCandle`, `isMarketOpen` | `/api/stock/today/[code]`, 주기 `LIVE_CANDLE_POLL_MS`(`lib/constants.ts`) |
| 검색창·글쓰기의 종목 후보 | `useStockSuggestions.ts`의 `useStockSuggestions`, `StockSuggestion` | 순서는 `lib/recent-stocks.ts`의 `rankStockSuggestions`, 개수 `LIMITS.SEARCH_SUGGESTIONS` |
| 최근 본 종목을 읽고 기록·지운다 | `useRecentStocks.ts`의 `useRecentStocks`, `recordRecentStock`, `removeRecentStock` | `STORAGE_KEYS.RECENT_STOCKS`. 쓰는 곳 `RecentStockTracker`(기록), `LeftNav`(목록·삭제), `PostComposer`(목록). 목록 규칙은 `lib/recent-stocks.ts` |
| 차트 메모(상태, 저장·삭제, 로그인 유저 ID) | `useChartMemos.ts`의 `useChartMemos`, `saveMemo`, `deleteMemo`, `memosMap` | `chart_memos` 테이블. 쓰는 곳 `StockChartSection`(메모 불러오기 effect는 거기 남아 있다) |
| 공매도·신용잔고 패널의 행을 읽고 봉에 맞춘다 | `useShortCreditRows.ts`의 `useShortCreditRows` | `short_sales`·`credit_balances` 테이블, `lib/short-credit.ts`. 패널이 켜졌을 때만 읽는다 |
| 캔들 차트의 콜백용 ref와 툴팁/인포바 전환 | `useCandleChartRefs.ts`의 `useCandleChartRefs` | 쓰는 곳 `CandleChart`. [chart 안내](../components/chart/CLAUDE.md) |
| 다크 여부(차트 색) | `useIsDark.ts`의 `useIsDark` | 쓰는 곳 `StockChartSection`, `IndexChart` |
| 스크롤 방향으로 모바일 하단바 숨김 | `useScrollAtTop.ts`의 `useScrollAtTop` | 쓰는 곳 `BottomBar`뿐이다(2026-12-04부터 데스크톱 헤더는 늘 보인다) |

## 지킬 것

- effect 안에서 곧바로 `setState`를 부르는 훅을 새로 만들면 린트(`react-hooks/set-state-in-effect`)에 걸린다. 기존 것은 기준선에 있다([tool 안내](../../tool/CLAUDE.md)). 그래서 `StockChartSection`의 지표 복원·캔들 fetch·메모 불러오기 effect는 훅으로 떼지 않고 남겼다([stock 안내](../components/stock/CLAUDE.md)).
- 훅은 브라우저 전용이라 파일에 `'use client'`를 붙인다. 파일 머리에는 무엇을 하는 훅인지 한 줄 주석을 단다(`outline.py`가 보여 준다).
- 새 데이터 훅은 위 두 방식 가운데 고른다: 여러 컴포넌트가 같은 값을 나눠 쓰면 `useQuery`와 같은 쿼리 키, 한 컴포넌트만 쓰면 `useEffect`. `useMutation`·`useInfiniteQuery`는 쓰지 않는다.
- `useTodayCandle`은 응답 `date`가 `kstToday()`가 아니면 버리고, 네트워크 오류는 삼키고 직전 값을 유지한다. 폴링은 평일 09:00~16:20(KST)만 하고 15:30 이후 첫 성공 응답에서 멈춘다.
- 실시간 구독·타이머·`AbortController`는 `useEffect` cleanup에서 푼다. Supabase 채널은 `supabase.removeChannel(...)`.
- 컴포넌트에서 훅으로 떼어 낼 때 effect의 순서·의존 배열·cleanup을 그대로 둔다. 떼어 낸 훅(`useChartMemos`, `useShortCreditRows`, `useCandleChartRefs`)은 부르는 컴포넌트 안에서의 호출 순서가 곧 effect 순서다. 호출 줄을 옮기지 않는다. 순수 계산은 훅이 아니라 `src/lib`로 보내고 `test/`에 테스트를 더한다.

## 파일

파일을 더하거나 지우면 이 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

| 파일 | 내용 |
| --- | --- |
| `useCandleChartRefs.ts` | `CandleChart`의 콜백용 ref 묶음(`memosRef`·`onDateClickRef`·`showTooltipRef`·`hoveredDateRef`·`tooltipRef`)과 그 동기화 effect, 툴팁/인포바 전환, 인포바 메모 버튼 클릭 |
| `useChartMemos.ts` | 종목 차트 메모(`chart_memos`)의 상태와 저장·삭제(`useChartMemos`). 로그인 유저 ID 확인 effect가 들어 있다 |
| `useIsDark.ts` | `<html>`의 `dark` 클래스를 `MutationObserver`로 따라가는 다크 여부(차트 테마 색용) |
| `useMarketIndicators.ts` | 시장지표(`/api/market/indicators`) 조회·1분 폴링(TanStack Query, 키 `market-indicators`). 서버가 읽은 값을 `initial`로 받는다 |
| `useMarketOverview.ts` | 시장 요약(`/api/market/indices`) 조회·폴링(TanStack Query, 장중 30초·그 밖 5분). 서버가 읽은 값을 `initial`로 받는다 |
| `useRecentStocks.ts` | 최근 본 종목(`useRecentStocks`, `recordRecentStock`, `removeRecentStock`). localStorage(`STORAGE_KEYS.RECENT_STOCKS`)를 `useSyncExternalStore`로 구독하고 같은 탭의 변경은 `recent-stocks-change` 이벤트로 알린다 |
| `useShortCreditRows.ts` | 공매도·신용잔고 행을 그 패널이 켜졌을 때만 종목별로 읽고 봉 날짜에 맞춘 점(`shortPoints`, `creditPoints`)으로 바꾼다 |
| `useScrollAtTop.ts` | 스크롤 방향으로 모바일 하단바 표시 여부(`useScrollAtTop`). 최상단·위로는 표시, 아래로는 숨김(임계 5px) |
| `useStockSuggestions.ts` | 입력 중인 검색어로 `stocks`에서 종목 후보 찾기(200ms 디바운스, `LIMITS.SEARCH_SUGGESTIONS`개). `StockSearch`, `PostComposer` |
| `useStockSummary.ts` | 종목 요약(`useStockSummary`, `/api/stocks/[code]/summary`: 장중 30초·그 밖 5분)과 호가(`useOrderBook`, `/api/stocks/[code]/orderbook`: 장중 15초, 장 밖은 폴링 없음). TanStack Query |
| `useStockTabData.ts` | 종목 상세 탭이 `/api/stocks/[code]/*` 응답의 `data` 배열을 불러오는 훅(`data`·`loading`·`error`). `url`이 바뀌면 이전 요청을 abort |
| `useTodayCandle.ts` | 오늘 캔들 폴링(`useTodayCandle`, `/api/stock/today/[code]`, `LIVE_CANDLE_POLL_MS`)과 정규장 여부(`isMarketOpen`, KST 09:00~15:30 평일) |
