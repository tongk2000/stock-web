# `src/lib/` 어댑터·순수 유틸·상수·서버 조회

위: [src 입구](../CLAUDE.md) → [저장소 규칙](../../CLAUDE.md). 위 문서의 규칙은 여기서 되풀이하지 않는다.

## 이 폴더

화면을 그리지 않는 코드다. 화면은 `src/components/`, 라우트·API는 `src/app/`, 전역 상태는 [`src/contexts/`](../contexts/CLAUDE.md), 훅은 [`src/hooks/`](../hooks/CLAUDE.md), 타입은 [`src/types/`](../types/CLAUDE.md).

| 구분 | 파일 | 서버 전용? |
| --- | --- | --- |
| 라이브러리 어댑터 | `supabase/client.ts`, `supabase/server.ts`, `supabase/normalize.ts`, `query-client.ts`(TanStack Query), `utils.ts`(`cn`) | `supabase/server.ts`만(`next/headers`) |
| 순수 유틸 | `format.ts`, `indicators.ts`, `candles.ts`, `chart-format.ts`, `chart-layout.ts`, `stored-settings.ts`, `short-credit.ts`, `parsers.ts`, `time.ts`, `discussion.ts`, `pagination.ts`, `market-index.ts`의 `parse*`·`downsample` | 아니다 |
| 상수 | `constants.ts` | 아니다 |
| 서버 전용 조회 | `rankings.ts`(`supabase/server`) | 그렇다. 클라이언트 컴포넌트에서 import하지 않는다 |
| 순수 유틸(최근 본 종목) | `recent-stocks.ts` | 아니다. 저장은 `hooks/useRecentStocks.ts` |
| 외부 호출 | `naver.ts`(네이버 증권, Route Handler·서버 페이지에서만), `market-index.ts`의 `fetchMarketOverview`·`fetchIndexCandles`(시장 지수), `naver-stocks.ts`(실시간 종목 목록·업종·테마·주요 뉴스), `market-indicators.ts`의 `fetchMarketIndicators`(시장지표), `stock-summary.ts`의 `fetchStockSummary`·`fetchOrderBook`, `stock-finance.ts`의 `fetchFinance`·`fetchResearch`, `post-reactions.ts`(클라이언트를 인자로 받는 좋아요 쓰기) | `naver.ts`와 각 파일의 `fetch*`는 서버. 타입·순수 함수(`parse*` 등)는 클라이언트도 import한다 |

TanStack Query는 `components/layout/query-provider.tsx`가 `QueryClientProvider`(`getQueryClient`, staleTime 5분)를 `app/layout.tsx`에 올린다. `useQuery`를 쓰는 곳은 시장 지수(`hooks/useMarketOverview.ts`, `components/market/IndexChart.tsx`), 시장지표(`hooks/useMarketIndicators.ts`), 종목 요약·호가(`hooks/useStockSummary.ts`)다. `useMutation`·`useInfiniteQuery`는 없고, 나머지 데이터는 `useEffect`의 `fetch`와 Supabase 호출로 가져온다.

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 토론 피드 페이지 크기 | `constants.ts` `PAGE_SIZE` | `DEFAULT`는 토론 게시판, `ROOM`은 종목방. 둘 다 한 쪽 크기(20) |
| SEO 색인 기준(좋아요·댓글 수) | `constants.ts` `ENGAGEMENT_THRESHOLD` | `app/sitemap.ts`, `app/discussions/[id]/page.tsx`가 쓴다. `robots.ts`는 안 쓴다 |
| 스토리지 키 | `constants.ts` `STORAGE_KEYS` | THEME·FAVORITES·INDICATORS·POST_AUTH_NEXT·RECENT_STOCKS. '지킬 것' |
| 차트 이평선 기본 기간 | `constants.ts` `MA_PERIODS` | `components/stock/ChartToolbar.tsx`(토글 버튼)와 `components/market/IndexChart.tsx`(`ma` 기본값)가 쓴다 |
| 랭킹 상수(표 크기, 허브 미리보기, 급증 평균 일수, 토론 핫 창) | `constants.ts` `RANKING` | `rankings.ts`, `app/rankings/**` |
| 검색·사이트맵·기업정보·일괄 시세 상한, 자동완성·최근 본 종목 수 | `constants.ts` `LIMITS` | `app/search/page.tsx`, `app/sitemap.ts`, `app/api/stock/today/route.ts`, `hooks/useStockSuggestions.ts`(`SEARCH_SUGGESTIONS`), `hooks/useRecentStocks.ts`(`RECENT_STOCKS`) |
| 오늘 봉 폴링 주기 | `constants.ts` `LIVE_CANDLE_POLL_MS` | `hooks/useTodayCandle.ts` |
| 상대 시간·원화 축약·퍼센트·천단위·부호 숫자 | `format.ts` `formatRelativeTime`, `formatKRWCompact`, `formatPercent`, `formatNumber`, `formatSigned` | 값이 없으면 `-` |
| 등락 색 클래스(상승 `text-up`, 하락 `text-down`) | `format.ts` `toneClass` | 토큰은 `app/globals.css`의 `--up`·`--down`. `components/stock/TabStatus.tsx`가 재수출한다 |
| 시장 지수: 타입, 코드·이름, 네이버 응답 정규화 | `market-index.ts` `DomesticIndex`, `MarketOverview`, `DOMESTIC_INDEX_CODES`, `INDEX_LABELS`, `isDomesticIndexCode`, `parseIndexQuote`, `parseIndexIntegration`, `parseIntraday`, `parseIndexCandles`, `downsample` | `components/market/*`, `hooks/useMarketOverview.ts` |
| 시장 지수: 조회(국내 3종 + 해외 3종 + 달러/원, 지수 일봉) | `market-index.ts` `fetchMarketOverview`, `fetchIndexCandles` | `app/page.tsx`, `app/indices/page.tsx`, `app/api/market/indices/**`. 캐시 30·60초 |
| KST 날짜·요일, 네이버 날짜 문자열 | `time.ts` `kstNow`, `kstToday`, `isKstWeekend`, `parseTradeDate` | '지킬 것' |
| 이평선·볼린저·RSI·OBV | `indicators.ts` `calcMA`, `calcBB`, `calcRSI`, `calcOBV` | `components/chart/CandleChart.tsx`, `components/chart/overlays.ts` |
| 일봉을 주·월봉으로 묶기 | `indicators.ts` `aggregateCandles`, `candleGroupKey` | `components/stock/StockChartSection.tsx` |
| KRX·NXT 일봉 합치기(통합 모드) | `candles.ts` `mergeCandles` | `components/stock/StockChartSection.tsx`. 테스트 `test/lib/candles.test.ts` |
| 차트 숫자 표기, 패널 legend 문구, 인포바·툴팁 HTML | `chart-format.ts` `fmt`, `fmtObv`, `fmtPct`, `formatAxisPrice`, `shortLegend`, `creditLegend`, `rsiLegend`, `buildDefaultInfoHtml`, `buildInfoBarHtml`, `buildTooltipHtml` | `components/chart/crosshair.ts`, `components/chart/pane-legends.ts`. 테스트 `test/lib/chart-format.test.ts` |
| 가격·서브 패널 높이 계산, legend 위치 | `chart-layout.ts` `calcPaneLayout`, `legendTops`, `TIMESCALE_H`, `MIN_PRICE_H` | `components/chart/CandleChart.tsx`, `components/chart/pane-drag.ts`. 테스트 `test/lib/chart-layout.test.ts` |
| 저장된 설정(JSON 문자열)을 기본값과 병합 | `stored-settings.ts` `mergeStoredSettings` | `components/stock/StockChartSection.tsx`의 `loadIndicators`. 테스트 `test/lib/stored-settings.test.ts` |
| 차트 공매도·신용잔고 점(정규화, 주·월봉 집계) | `short-credit.ts` `normalizeShortSales`, `normalizeCreditBalances`, `alignShortSales`, `alignCreditBalances`, `toNum` | 주·월봉 공매도 비중 = 기간 합계 수량 ÷ 봉 거래량(통합 모드는 합산 거래량이 분모), 신용잔고율 = 기간 마지막 값 |
| 랭킹: 거래대금·거래량 급증 | `rankings.ts` `getVolumeRanking` | 거래대금은 네이버 실시간 목록(`fetchLiveStocks`)이 먼저, 실패하면 뷰 `v_daily_change`. 급증은 뷰 `v_volume_surge` |
| 랭킹: 등락률, 52주 신고·신저가 | `rankings.ts` `getMoversRanking` | 상승·하락은 네이버 실시간 목록이 먼저(ETF·ETN 제외), 실패하면 뷰 `v_daily_change`. 52주는 뷰 `v_52w_extremes` |
| 랭킹: 토론 핫 종목 | `rankings.ts` `getTrendingRanking` | `posts`를 24시간 창으로 집계. 점수 = 글 수 + 좋아요 x 0.5 |
| 랭킹: 유동물량 대비 거래량 | `rankings.ts` `getFloatVolumeRanking` | 뷰 `v_float_volume_ranking` |
| 랭킹: 섹터, 섹터 구성 종목 | `rankings.ts` `getSectorRanking`, `getSectorConstituents` | 뷰 `v_sector_ranking`, `v_daily_change` |
| 랭킹: 시총·PER·PBR·ROE | `rankings.ts` `getValuationRanking` | 뷰 `v_latest_financials` |
| 네이버 실시간 종목 목록(거래대금·상승·하락·시총·인기 검색·거래량), 랭킹 표 행으로 바꾸기 | `naver-stocks.ts` `fetchLiveStocks`, `parseLiveStock`, `liveToRankingRows`, `LiveSort` | `rankings.ts`, `app/page.tsx`. 캐시 30초, 100행씩 받고 25개를 넘으면 두 쪽 |
| 업종·테마 목록과 상세(소속 종목) | `naver-stocks.ts` `fetchStockGroups`, `fetchStockGroupDetail`, `parseStockGroup` | `app/industries/**`, `app/themes/**`, `app/page.tsx`. 목록 60초·상세 30초 |
| 증권 주요 뉴스 | `naver-stocks.ts` `fetchMarketNews`, `parseMarketNews` | `app/news/page.tsx`, `app/page.tsx`. 캐시 120초 |
| 시장지표(환율·금리·에너지·금속·해외 지수) 정의·조회·묶기 | `market-indicators.ts` `INDICATOR_GROUPS`, `SUMMARY_CODES`, `indicatorRequest`, `toIndicatorQuote`, `buildGroups`, `pickSummary`, `formatTradedAt`, `fetchMarketIndicators` | `app/api/market/indicators/route.ts`, `app/indicators/page.tsx`, `app/page.tsx`. 캐시 60초 |
| 종목 요약(지표·컨센서스·동일업종)·호가 정규화와 조회 | `stock-summary.ts` `parseStockSummary`, `parsePeer`, `parseOrderBook`, `parseKrwText`, `rangePosition`, `upsidePercent`, `recommLabel`, `formatKrwUnits`, `fetchStockSummary`, `fetchOrderBook` | `app/api/stocks/[code]/{summary,orderbook}`. 캐시 `SUMMARY_REVALIDATE` 30초·`ORDERBOOK_REVALIDATE` 15초 |
| 종목 재무(연간·분기)와 증권사 리서치 | `stock-finance.ts` `parseFinance`, `parseResearch`, `researchUrl`, `fetchFinance`, `fetchResearch` | `app/api/stocks/[code]/{finance,research}`. 재무 3600초·리서치 600초 |
| 최근 본 종목 목록 고치기, 자동완성 순서 | `recent-stocks.ts` `addRecentStock`, `parseRecentStocks`, `rankStockSuggestions` | `hooks/useRecentStocks.ts`, `components/stock/StockSearch.tsx` |
| 네이버 시세·뉴스·공시·수급·지수 호출 | `naver.ts` `fetchNaverJson`, `NAVER_HOSTS`, `isStockCode` | `app/api/stocks/[code]/**`, `market-index.ts`, `naver-stocks.ts`, `market-indicators.ts`, `stock-summary.ts`, `stock-finance.ts`. 호스트가 셋이다(`MOBILE` 기본, `API` 지수 차트·해외 지수, `FRONT` 환율) |
| 네이버 응답 문자열을 숫자로 | `parsers.ts` `parseInt0`, `parseFloat0`, `parseDecimalOrNull`, `parseKrwAmount` | `app/api/stock/today/**`, `app/api/stocks/[code]/**` |
| 아바타 글자·색, 종목별 글 수 | `discussion.ts` `avatarInitial`, `hashIndex`, `countPostsByStock`, `UNKNOWN_AUTHOR` | `components/discussion/parts.tsx`, `app/discussions/page.tsx` |
| 토론 게시판의 주소 쿼리(검색어·정렬·범위·쪽) | `discussion.ts` `parseBoardParams`, `boardHref`, `BoardParams`, `DEFAULT_BOARD_PARAMS` | `app/discussions/page.tsx`, `components/discussion/DiscussionBoard.tsx` |
| 쪽 번호(전체 쪽 수, 주소의 쪽 번호 다듬기, 번호 줄) | `pagination.ts` `totalPagesOf`, `parsePage`, `paginationItems` | `components/ui/pagination.tsx` |
| 좋아요·싫어요 행 쓰기 | `post-reactions.ts` `addReaction`, `removeReaction` | `discussion/DiscussionSection.tsx`, `PostLikeButtons.tsx`. 토글 규칙은 호출부 |
| Supabase 클라이언트, 조인 결과 정규화 | `supabase/server.ts` `createClient`, `supabase/client.ts` `createClient`, `supabase/normalize.ts` `firstOrNull` | '지킬 것' |

테스트는 test/lib/<이름>.test.ts에 있다: candles, chart-format, chart-layout, constants, discussion, format, indicators, market-index(순수 함수만), market-indicators, naver, pagination, naver-stocks, parsers, recent-stocks, short-credit, stock-finance, stock-summary, stored-settings, time, supabase/normalize. 아직 없는 것은 `rankings.ts`, `post-reactions.ts`, `query-client.ts`, `utils.ts`, `supabase/client.ts`, `supabase/server.ts`다. 순수 함수를 고치면 그 테스트도 고친다. `naver-stocks.ts` 등의 `fetch*`(네트워크)는 테스트하지 않는다.

## 지킬 것

- 페이지 크기, 임계값, 스토리지 키, 결과 상한처럼 여럿이 같이 쓰는 값은 사용처에 리터럴로 쓰지 말고 `constants.ts`에서 바꾼다. 새 값도 여기에 둔다.
- `STORAGE_KEYS`의 값(리터럴)은 바꾸지 않는다. 이미 배포된 사용자 브라우저에 그 이름으로 들어 있어 바꾸면 테마·즐겨찾기·지표 설정·로그인 복귀 경로·최근 본 종목이 사라진다. 상수 이름만 정리한다. `THEME`이 `vite-ui-theme`인 것은 shadcn 초기 템플릿(Vite)에서 온 이름이라 그대로 둔다. 차트 패널 높이 키(`pane-h-*`)는 `STORAGE_KEYS`가 아니라 `components/chart/chart-constants.ts`의 `PANE_KEYS`에 있다.
- `RANKING.VOLUME_SURGE_LOOKBACK_DAYS`(20)는 `supabase/migrations/20261122000002_volume_surge_view.sql`의 20일과 같아야 한다. 상수만 바꿔서는 뷰가 안 바뀐다.
- Supabase 클라이언트: 서버 컴포넌트·Route Handler·서버 전용 조회는 `@/lib/supabase/server`의 `await createClient()`(`cookies()`가 비동기). 클라이언트 컴포넌트는 `@/lib/supabase/client`의 `createClient()`(동기). `createBrowserClient`가 싱글톤을 돌려주므로 여러 곳에서 불러도 같은 인스턴스다. `server.ts`의 `setAll` try/catch는 서버 컴포넌트(읽기 전용)에서 쿠키 쓰기가 실패해서 둔 것이다. 정상이니 건드리지 않는다. `server.ts`를 클라이언트 컴포넌트에서 import하면 빌드가 깨진다.
- 클라이언트 코드에서 `SUPABASE_SERVICE_ROLE_KEY`를 쓰지 않는다. 공개 번들에 들어간다. 지금 `src/`에 이 키를 읽는 코드는 없다. 클라이언트는 `NEXT_PUBLIC_SUPABASE_URL`·`NEXT_PUBLIC_SUPABASE_ANON_KEY`만 쓴다.
- 랭킹 뷰 `v_daily_change`, `v_52w_extremes`, `v_volume_surge`는 머티리얼라이즈드 뷰다(`supabase/migrations/20261122000001_ranking_materialized_views.sql`, `20261122000002_volume_surge_view.sql`). 일봉 수집 뒤 `refresh_ranking_views()`가 돌아야 새 값이 보인다. `rankings.ts` 머리 주석의 `20260419000001_add_ranking_views.sql`은 옛 정의다. `rankings.ts`가 `components/stock/RankingTable`에서 `import type`으로 가져오는 `RankingTableRow`는 타입뿐이라 괜찮다.
- `kstNow()`의 `Date`는 KST 시각을 UTC인 척 담은 값이라 `getUTCHours()`·`getUTCDay()`로 읽는다. `getHours()`로 읽으면 어긋난다.
- `parseInt0`·`parseFloat0`은 실패하면 0이다. 0과 '값 없음'을 구분할 지표(PER·PBR 등)는 `parseDecimalOrNull`.
- `getSectorConstituents`는 포맷된 문자열 `metric`을 `parseFloat`해 정렬한다. `formatPercent`의 표시 형식을 바꾸면 정렬이 깨진다.

## 파일

파일을 더하거나 지우면 이 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

| 파일 | 내용 |
| --- | --- |
| `candles.ts` | 거래소별 일봉 순수 함수. KRX·NXT 일봉 합치기 `mergeCandles` |
| `chart-format.ts` | 캔들 차트의 숫자 표기, 보조지표 legend 문구, 인포바·툴팁 HTML을 만드는 순수 함수(`fmt`, `shortLegend`, `buildTooltipHtml` 등) |
| `chart-layout.ts` | 캔들 차트의 가격·서브 패널 높이 계산 순수 함수(`calcPaneLayout`, `legendTops`) |
| `constants.ts` | 전역 상수: `PAGE_SIZE`, `ENGAGEMENT_THRESHOLD`, `STORAGE_KEYS`(`RECENT_STOCKS` 포함), `MA_PERIODS`, `RANKING`, `LIMITS`(`SEARCH_SUGGESTIONS`·`RECENT_STOCKS` 포함), `LIVE_CANDLE_POLL_MS` |
| `discussion.ts` | 토론 화면용 순수 함수: 아바타 글자(`avatarInitial`)와 색 고르기(`hashIndex`), 종목별 글 수 세기(`countPostsByStock`), 게시판 주소 쿼리(`parseBoardParams`, `boardHref`) |
| `format.ts` | 표시 포맷: 상대 시간, 원화 축약(만·억·조), 부호 퍼센트, 천단위, 부호 숫자(`formatSigned`), 등락 색 클래스(`toneClass`) |
| `indicators.ts` | 순수 지표 계산(MA, 볼린저, RSI, OBV)과 `aggregateCandles`, 묶음 키 `candleGroupKey` |
| `market-index.ts` | 시장 지수(코스피·코스닥·코스피200, 다우·나스닥·S&P 500, 달러/원): 타입, 네이버 응답 정규화(순수), 서버 조회 `fetchMarketOverview`·`fetchIndexCandles` |
| `market-indicators.ts` | 시장지표(환율·금리·원자재·해외 지수·변동성) 묶음 정의(`INDICATOR_GROUPS`), 네이버 응답 정규화(순수), 서버 조회 `fetchMarketIndicators`(캐시 60초) |
| `naver-stocks.ts` | 네이버 실시간 종목 목록(`fetchLiveStocks`), 업종·테마(`fetchStockGroups`, `fetchStockGroupDetail`), 증권 주요 뉴스(`fetchMarketNews`)와 응답 정규화·`RankingTableRow` 변환(`liveToRankingRows`). 조회는 서버 전용 |
| `naver.ts` | 서버 전용. 네이버 증권 JSON 호출 `fetchNaverJson`(3초 타임아웃, 실패는 `null`, 호스트는 `NAVER_HOSTS`), 종목코드 검사 |
| `pagination.ts` | 쪽 나누기 순수 함수: 전체 쪽 수(`totalPagesOf`), 쪽 번호 다듬기(`parsePage`), 쪽 번호 줄의 칸(`paginationItems`) |
| `parsers.ts` | 네이버 응답 문자열 파싱: 정수, 실수, 조·억 금액, 값 없음은 `null` |
| `post-reactions.ts` | 좋아요·싫어요 행 추가·삭제. 카운트는 DB 트리거가 올린다 |
| `query-client.ts` | TanStack `QueryClient` 생성. 서버는 매번 새로, 브라우저는 싱글톤 |
| `rankings.ts` | 서버 전용. 랭킹 페이지용 조회 7종이 `RankingTableRow[]`(섹터 순위는 `SectorRankingRow[]`)를 돌려준다 |
| `recent-stocks.ts` | 최근 본 종목 목록 규칙(`addRecentStock`, `parseRecentStocks`)과 검색 자동완성 순서(`rankStockSuggestions`). 순수 함수 |
| `short-credit.ts` | 차트 공매도·신용잔고 패널용: DB 행 숫자 정규화, 봉 날짜에 맞춘 점(주·월봉 집계) |
| `stock-finance.ts` | 종목 재무(연간·분기 `parseFinance`)와 증권사 리서치(`parseResearch`, `researchUrl`) 정규화, 서버 조회 `fetchFinance`·`fetchResearch` |
| `stock-summary.ts` | 종목 요약(지표·컨센서스·동일업종 `parseStockSummary`)과 호가(`parseOrderBook`) 정규화, 범위 위치·괴리율·투자의견 계산, 서버 조회 `fetchStockSummary`·`fetchOrderBook` |
| `stored-settings.ts` | localStorage에 JSON으로 저장한 설정을 기본값과 병합하는 순수 함수 `mergeStoredSettings` |
| `time.ts` | KST 헬퍼(`kstNow`, `kstToday`, `isKstWeekend`)와 `parseTradeDate` |
| `utils.ts` | `cn`(clsx + tailwind-merge) |

### `supabase/`

| 파일 | 내용 |
| --- | --- |
| `client.ts` | 브라우저용 `createClient`(동기, 싱글톤) |
| `normalize.ts` | 조인 결과(객체·1개 배열·null)를 하나로 `firstOrNull` |
| `server.ts` | 서버용 `createClient`(async, `cookies()` 세션) |
