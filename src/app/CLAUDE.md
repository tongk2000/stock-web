# `src/app/` 라우트와 API

위: [src 입구](../CLAUDE.md) → [저장소 규칙](../../CLAUDE.md). 위 문서의 규칙은 여기서 되풀이하지 않는다.

## 이 폴더

App Router의 라우트다. 페이지(`page.tsx`)는 서버 컴포넌트가 기본이고 `lib/supabase/server.ts`로 읽은 데이터를 클라이언트 컴포넌트에 넘긴다(`'use client'` 페이지는 `auth/return`, `auth/setup`뿐). Route Handler는 `api/**`와 `auth/callback`. 루트에는 `layout.tsx`, `not-found.tsx`, `sitemap.ts`, `robots.ts`, `globals.css`. 화면 부품은 [components](../components/CLAUDE.md), 랭킹 쿼리와 `naver.ts`는 [lib](../lib/CLAUDE.md), 전역 상태는 [contexts](../contexts/CLAUDE.md), 훅은 [hooks](../hooks/CLAUDE.md), DB 행 타입은 [types](../types/CLAUDE.md).

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 홈(시장 지수 → 시장지표 → 관심 종목 → 오늘의 랭킹 + 업종·테마 상위 → 주요 뉴스 → 토론) | `page.tsx`의 `Home`, `MarketSection`, `IndicatorSection`, `RankingSection`, `GroupSection`, `NewsSection` | 구역마다 `Suspense`. 지수 `fetchMarketOverview`, 지표 `fetchMarketIndicators`, 랭킹 `getVolumeRanking`·`getMoversRanking`·`fetchLiveStocks('popular')`, 업종·테마 `fetchStockGroups`, 뉴스 `fetchMarketNews`(6건). 관심 종목·토론은 클라이언트 `FavoriteStockPrices`·`HomeDiscussion`이 가져온다 |
| 시장지표 페이지(주소 indicators) | `indicators/page.tsx`의 `IndicatorsPage`, `metadata` | `fetchMarketIndicators` → `IndicatorBoard`(이후 1분 폴링) |
| 시장지표 API | `api/market/indicators/route.ts`의 `GET` | `lib/market-indicators.ts`. 쓰는 곳 `useMarketIndicators` |
| 증권 뉴스(주소 news) | `news/page.tsx`의 `NewsPage`, `NEWS_COUNT` | `fetchMarketNews` → `MarketNewsList` 30건 |
| 지수 페이지(주소 indices, `?code=`) | `indices/page.tsx`의 `IndicesPage`, `resolveCode`, `generateMetadata` | `fetchMarketOverview` → `IndexDashboard`. 코드는 KOSPI·KOSDAQ·KPI200(그 밖은 KOSPI) |
| 시장 지수 API(요약, 지수 일봉) | `api/market/indices/route.ts`의 `GET`, `api/market/indices/[code]/candles/route.ts`의 `GET` | `lib/market-index.ts`. 쓰는 곳 `useMarketOverview`, `IndexChart` |
| 없는 주소·`notFound()` 화면 | `not-found.tsx`의 `NotFound` | |
| 검색(종목과 토론글) | `search/page.tsx`의 `SearchPage` | stocks, posts, profiles. 상한 `LIMITS.SEARCH_STOCKS`·`SEARCH_POSTS` |
| 종목 상세(주소 stocks/코드) | `stocks/[code]/page.tsx`의 `StockPage`, `generateMetadata` | stocks, discussion_rooms. 차트 아래 `StockSummaryPanel`, 화면에 없는 `RecentStockTracker`가 최근 본 종목에 기록. 스켈레톤 `stocks/[code]/loading.tsx` |
| 토론 게시판(주소 discussions, `?q=`·`sort`·`scope`·`page`) | `discussions/page.tsx`의 `DiscussionsPage`, `fetchHotStocks`, `HOT_SAMPLE_POSTS`, `HOT_STOCKS` | 쿼리는 `lib/discussion.ts`의 `parseBoardParams`가 읽고 주소는 `boardHref`가 만든다. 피드·전환·글쓰기·쪽 번호는 클라이언트 `DiscussionBoard`. posts, stocks |
| 토론 글 상세(주소 discussions/ID) | `discussions/[id]/page.tsx`의 `PostDetailPage`, `fetchPostWithStock`, `isIndexable`, `generateMetadata` | posts, stocks. SEO는 '지킬 것' |
| 랭킹 허브(주소 rankings) | `rankings/page.tsx`의 `RankingsHubPage`, `HubCard` | 네 랭킹 미리보기 |
| 거래대금·급증(주소 rankings/volume) | `rankings/volume/page.tsx`의 `VolumeRankingPage` | `getVolumeRanking`. 거래대금은 네이버 실시간 목록이 먼저, 실패하면 뷰 v_daily_change. 급증은 뷰 v_volume_surge |
| 등락률·52주(주소 rankings/movers) | `rankings/movers/page.tsx`의 `MoversRankingPage`, `TABS`, `VALID` | `getMoversRanking`. 상승·하락은 네이버 실시간 목록이 먼저, 실패하면 뷰 v_daily_change. 52주는 뷰 v_52w_extremes |
| 가치·시총(주소 rankings/valuation) | `rankings/valuation/page.tsx`의 `ValuationRankingPage`, `HEADERS` | `getValuationRanking`, 뷰 v_latest_financials |
| 토론 핫 종목(주소 rankings/trending) | `rankings/trending/page.tsx`의 `TrendingRankingPage` | `getTrendingRanking`, posts. `RANKING.TRENDING_WINDOW_HOURS` |
| 유동물량 대비 거래량(주소 rankings/float-volume) | `rankings/float-volume/page.tsx`의 `FloatVolumeRankingPage` | `getFloatVolumeRanking`, 뷰 v_float_volume_ranking |
| 업종과 상세(주소 industries, industries/번호) | `industries/page.tsx`의 `IndustriesRankingPage`, `TABS`, `industries/[no]/page.tsx`의 `IndustryDetailPage`, `parseNo` | `fetchStockGroups('industry')`, `fetchStockGroupDetail`, `GroupRankingTable`. 네이버 분류, 장중 실시간, 번호가 숫자가 아니거나 없으면 `notFound()` |
| 테마와 상세(주소 themes, themes/번호) | `themes/page.tsx`의 `ThemesRankingPage`, `PAGE_ROWS`, `themes/[no]/page.tsx`의 `ThemeDetailPage`, `parseNo` | `fetchStockGroups('theme')`, `fetchStockGroupDetail`. 상세는 테마 설명과 종목별 편입 이유, ETF·ETN은 뺀다 |
| 섹터와 드릴다운(주소 rankings/sectors, rankings/sectors/이름) | `rankings/sectors/page.tsx`의 `SectorsRankingPage`, `rankings/sectors/[name]/page.tsx`의 `SectorDetailPage` | `getSectorRanking`·`getSectorConstituents`, 뷰 v_sector_ranking |
| 로그인 콜백·복귀·닉네임(주소 auth/callback, auth/return, auth/setup) | `auth/callback/route.ts`의 `GET`, `auth/return/page.tsx`의 `AuthReturnPage`, `auth/setup/page.tsx`의 `SetupPage`, `consumeNextPath` | '지킬 것'의 인증 흐름 |
| 여러 종목 오늘 시세(Naver 직접) | `api/stock/today/route.ts`의 `GET`, `fetchPrice` | Naver basic, `LIMITS.BATCH_PRICE_CODES`. 쓰는 곳 `FavoriteStockPrices` |
| 한 종목 오늘 캔들(Naver 직접) | `api/stock/today/[code]/route.ts`의 `GET`, `getInfoNum`, `parseTradeDateOrToday` | Naver basic과 integration. 쓰는 곳 `useTodayCandle` |
| 기업정보 탭(Supabase + Naver 보강) | `api/stocks/[code]/company-info/route.ts`의 `GET`, `fetchNaverSupplement`, `okData` | stocks, v_latest_financials, candles, credit_balances(신용잔고비율) |
| 시세·수급·뉴스·공시 탭(Naver 프록시) | `api/stocks/[code]/quote/route.ts`, `api/stocks/[code]/flow/route.ts`, `api/stocks/[code]/news/route.ts`, `api/stocks/[code]/disclosures/route.ts`의 `GET` | `lib/naver.ts`의 `fetchNaverJson`, `isStockCode`. 쓰는 곳 `useStockTabData` |
| 투자 정보 패널·동일업종 비교(요약) | `api/stocks/[code]/summary/route.ts`의 `GET` | `lib/stock-summary.ts` `fetchStockSummary`. 쓰는 곳 `useStockSummary` |
| 호가 | `api/stocks/[code]/orderbook/route.ts`의 `GET` | `lib/stock-summary.ts` `fetchOrderBook`. 쓰는 곳 `useOrderBook` |
| 재무 탭(`?period=annual\|quarter`) | `api/stocks/[code]/finance/route.ts`의 `GET` | `lib/stock-finance.ts` `fetchFinance`. 쓰는 곳 `FinanceSection`(자체 `fetch`) |
| 리서치 탭 | `api/stocks/[code]/research/route.ts`의 `GET` | `lib/stock-finance.ts` `fetchResearch`. 쓰는 곳 `useStockTabData` |
| 색인 기준, 사이트맵, robots | `lib/constants.ts`의 `ENGAGEMENT_THRESHOLD`, `sitemap.ts`의 `sitemap`, `robots.ts`의 `robots` | 글 상세 `isIndexable`과 같은 상수 |
| Provider 순서, 테마 스크립트, 기본 메타데이터, 뷰포트 | `layout.tsx`의 `RootLayout`, `scriptStr`, `metadata`, `viewport` | '지킬 것' |
| 색 토큰(캔버스·카드·브랜드 파랑·등락 색), 다크 모드 값 | `globals.css`의 `:root`, `.dark`, `@theme inline` | 쓰는 법은 [components 안내](../components/CLAUDE.md)의 '디자인 규약' |

## 지킬 것

- **인증 흐름.** 로그인 → `AuthContext.signInWithGoogle(next?)`가 복귀 경로(내부 경로만, `/auth/*`에서는 `/`)를 sessionStorage `POST_AUTH_NEXT`에 두고 OAuth로 보낸다 → `/auth/callback`이 세션을 교환하고 profiles의 `onboarded`를 본다 → true면 `/auth/return`(저장된 경로로 `replace`), false면 `/auth/setup`(닉네임 2~20자, 중복은 코드 23505, `onboarded=true`). 복귀 경로를 `redirectTo` 쿼리에 붙이지 않는다: Supabase 허용 URL 매칭에서 빠져 Site URL로 폴백될 수 있다. `return`·`setup`은 `/`로 시작하고 `//`로 시작하지 않는 경로만 따른다(open redirect 방지).
- 교환 실패는 `/?error=auth`로 가는데 이 쿼리를 읽는 코드는 찾지 못했다. 사용자에게 안내가 안 뜬다.
- **`params`·`searchParams`는 Promise다.** 페이지·Route Handler·`generateMetadata` 모두 `await` 한다.
- **SEO.** 참여도 낮은 글은 `noindex, follow`(저품질 글이 도메인 평판을 깎지 않게). 기준은 좋아요 또는 댓글 수가 `ENGAGEMENT_THRESHOLD`(3) 이상. `sitemap.ts`와 `discussions/[id]/page.tsx`의 `isIndexable`이 같은 상수를 쓰니 한쪽만 바꾸지 않는다. 글이 없으면 `noindex, nofollow`. 글 상세만 `canonical`·`openGraph`를 둔다.
- 종목 상세·검색·토론 목록·랭킹에는 `robots` 지정이 없다(색인 허용). 랭킹은 sitemap에 없다(지수·시장지표·뉴스 페이지는 있다). robots.txt는 `/auth/`만 막는다.
- **절대 URL은 `NEXT_PUBLIC_SITE_URL`**(기본 `http://localhost:3000`). 지금 `layout.tsx`·`sitemap.ts`·`robots.ts`가 각자 `SITE_URL`을 정의하니 새로 쓸 때 같은 식으로 맞춘다.
- **테마 플래시.** `<head>`의 인라인 스크립트 `scriptStr`이 하이드레이션 전에 localStorage의 `STORAGE_KEYS.THEME`을 읽어 `<html>`에 `light`/`dark`를 붙인다. `ThemeProvider`만 믿지 말고 이 스크립트가 살아 있는지 본다. 키는 상수로 주입되고 `<html>`에 `suppressHydrationWarning`이 있다. 리터럴은 바꾸지 않는다.
- **`viewport-fit=cover`**(`layout.tsx`의 `viewport`). 화면 끝까지 그리고 노치·홈 인디케이터는 `env(safe-area-inset-*)`로 직접 띄운다(모바일 머리의 위, `BottomBar`의 아래, `<body>`의 좌우). 이 설정을 빼면 `env()`가 0이 되어 하단 바가 화면 끝에 붙는다.
- **Provider 순서**(`RootLayout`): `ThemeProvider` → `AuthProvider` → `FavoritesProvider`(`useAuth`를 쓰니 Auth 안쪽) → `SidebarProvider` → `QueryProvider` → `AppHeader`, (`LeftNav`, `children`, `SiteFooter`), `BottomBar`. `QueryProvider`가 헤더까지 감싸야 헤더의 지수 띠(`IndexTicker`)와 페이지가 같은 쿼리(`market-overview`)를 나눠 쓴다.
- **주소는 메뉴 묶음을 따른다.** 시장(`/indices`, `/indicators`, `/industries`, `/themes`, `/news`), 랭킹(`/rankings/**`), 커뮤니티(`/discussions`). 업종·테마는 2026-12-04 하루 동안 `/rankings/` 아래에 있었고 그 주소는 `next.config.ts`의 `redirects`가 새 주소로 보낸다. 새 페이지를 더하면 `components/layout/LeftNav.tsx`의 `navGroups`에도 맞는 묶음에 넣는다([layout 안내](../components/layout/CLAUDE.md)).
- **페이지 틀은 `PageShell`.** 페이지에서 `<main>`과 폭을 직접 잡지 않는다(`components/layout/PageShell.tsx`). 본문 아래 `SiteFooter`가 붙으니 `min-h-screen`을 쓰면 꼬리말이 화면 밖으로 밀린다.
- **시장 지수는 네이버를 서버에서 부른다**(`lib/market-index.ts`). 홈과 지수 페이지는 첫 화면용으로 서버에서 한 번 읽고(홈은 `Suspense` 안), 이후는 클라이언트가 `/api/market/indices`를 폴링한다. 이 라우트는 `Cache-Control: s-maxage=20`으로 CDN에 맡기고, 국내 지수를 하나도 못 받으면 502다. `api/market/indices/[code]/candles`는 코드가 KOSPI·KOSDAQ·KPI200이 아니면 400.
- **외부 API 실패 처리가 라우트마다 다르다.** `quote`·`flow`·`news`·`disclosures`는 `fetchNaverJson`(3초 타임아웃, `next.revalidate` 60·60·300·300초)이 `null`이면 502 `upstream failed`, 코드가 6자리 숫자가 아니면 400. 새 라우트도 같다: `summary`·`orderbook`·`finance`·`research`는 코드가 틀리면 400, 받지 못하면 502(`fetchNaverJson` 캐시 30·15·3600·600초). 응답 `Cache-Control`은 `summary` `s-maxage=20`, `orderbook` `s-maxage=10`, `finance`·`research`는 지정하지 않는다. `api/market/indicators`는 묶음을 하나도 못 받을 때만 502이고 `s-maxage=60`이다(일부만 받으면 받은 것만 담는다). `finance`의 `period`는 `quarter`가 아니면 `annual`로 본다. `company-info`는 Naver를 1.2초 타임아웃으로 보강에만 쓰고 실패해도 응답하며, Supabase `select`가 실패하면 컬럼을 줄여 한 번 더 조회한다. `api/stock/today*`는 `cache: 'no-store'`.
- `api/stock/today/[code]`는 `code`를 검증하지 않고 Naver URL에 넣고 타임아웃도 없다. 새 라우트는 `isStockCode`로 먼저 거른다.
- 홈·랭킹의 거래대금·상승·하락은 네이버 목록을 서버에서 부른다(`lib/rankings.ts`가 먼저 시도하고 실패하면 DB 뷰). 업종·테마·뉴스는 폴백이 없어 받지 못하면 `EmptyState` 안내만 그린다. 홈의 구역은 각자 `Suspense`라 하나가 늦어도 나머지가 먼저 뜬다.
- 랭킹 페이지는 `export const revalidate`(valuation 300, 나머지 60. 업종·테마도 60)를 두지만 데이터를 `createClient()`(`cookies()`)로 읽는다. 실제로 캐시되는지는 확인 못 함.
- 종목이 없으면 `stocks/[code]/page.tsx`는 `notFound()`가 아니라 안내 문구를 200으로 그린다.
- Next.js 16은 학습 데이터와 다를 수 있다. 라우트 규약이 헷갈리면 `node_modules/next/dist/docs/`를 먼저 본다.

## 파일

파일 표는 [FILES.md](FILES.md)에 있다(이 안내가 길어져 뺐다. 저절로 읽히지 않으니 `grep -n '낱말' FILES.md`로 찾는다). 파일을 더하거나 지우면 그 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.
