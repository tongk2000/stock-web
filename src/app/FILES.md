# `src/app/` 파일 표

위: [폴더 안내](CLAUDE.md). 폴더 안내에서 뺀 파일 표다. 파일을 더하거나 지우면 여기를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

## 파일

| 파일 | 내용 |
| --- | --- |
| `favicon.ico` | 사이트 아이콘(App Router 규약으로 자동 연결) |
| `globals.css` | Tailwind v4 진입, 라이트·다크 색 토큰(`:root`, `.dark`: 캔버스·카드·브랜드 파랑 `--primary`·등락 색 `--up`/`--down`), `@custom-variant dark`, `@utility scrollbar-none`, iOS 입력 줌 방지, 차트 패널 구분선 |
| `layout.tsx` | 루트 레이아웃(서버). `lang="ko"`, Geist 폰트(라틴)와 Pretendard CDN 스타일시트(한글, 글꼴 순서는 `globals.css`의 `--font-sans`), 기본 `metadata`, 테마 FOUC 스크립트, Provider 중첩, `AppHeader`·`LeftNav`·`SiteFooter`·`BottomBar` 배치 |
| `not-found.tsx` | 404 화면(없는 주소, `notFound()`) |
| `page.tsx` | 홈(서버). 시장 지수(`MarketBoard`), 시장지표 줄(`IndicatorStrip`), 관심 종목(`FavoriteStockPrices`), 오늘의 랭킹(`RankingTabsCard`: 거래대금·인기·상승·하락)과 업종·테마 상위(`GroupTopCard`), 주요 뉴스(`MarketNewsList`), 토론(`HomeDiscussion`) |
| `robots.ts` | `/robots.txt`. 전체 허용, `/auth/` 차단, sitemap 주소는 `NEXT_PUBLIC_SITE_URL` |
| `sitemap.ts` | `/sitemap.xml`. 홈·토론 목록·지수·시장지표·뉴스·stocks 전체·참여도(`ENGAGEMENT_THRESHOLD`) 넘는 posts(`LIMITS.SITEMAP_MAX_POSTS`까지) |

### `api/market/indicators/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET`. 시장지표(환율·금리·에너지·금속·해외 지수) `{ groups, fetchedAt }`. 하나도 못 받으면 502, CDN 캐시 60초 |

### `api/market/indices/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET`. 시장 요약: 국내 지수 3종(시세·수급·등락 종목 수·장중 추이), 해외 지수 3종, 달러/원. CDN 캐시 20초 |

### `api/market/indices/[code]/candles/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET`. 지수 일봉(최근 3년)을 `Candle[]`로. 코드 검증(`isDomesticIndexCode`), CDN 캐시 60초 |

### `api/stock/today/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET ?codes=`. 6자리 코드만 받아 `LIMITS.BATCH_PRICE_CODES`개로 자르고 Naver basic에서 종가·등락·날짜를 모아 `{ prices }`로 답한다. 실패 종목은 키가 빠진다 |

### `api/stock/today/[code]/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET`. 한 종목의 오늘 캔들을 Naver basic으로 만든다. 빈 필드는 integration `totalInfos`로, 그래도 없으면 시가·종가 min/max로 메운다 |

### `api/stocks/[code]/company-info/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET`. 기업정보 탭: stocks 메타, v_latest_financials, KRX 일봉 252개(5·20일·52주 고저), credit_balances 최신 신용잔고율, Naver integration 보강 |

### `api/stocks/[code]/disclosures/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET`. Naver 공시 20건(300초 캐시)을 `{ id, title, source, publishedAt, url }`로 |

### `api/stocks/[code]/finance/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET ?period=annual\|quarter`. Naver 연간·분기 실적을 `{ data: { periods, rows } }`로(3600초 캐시). 재무가 없는 종목은 빈 배열 |

### `api/stocks/[code]/flow/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET`. Naver 투자자별 순매수 20영업일(60초 캐시). 전일대비 부호를 방향 코드로 맞춘다 |

### `api/stocks/[code]/news/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET`. Naver 뉴스 20묶음에서 묶음별 첫 기사만(300초 캐시) |

### `api/stocks/[code]/orderbook/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET`. 매도·매수 5단계 호가 `{ data: OrderBook }`(15초 캐시, CDN 10초). 네이버 호가는 지연 시세 |

### `api/stocks/[code]/quote/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET`. Naver 일별 시세 20영업일(60초 캐시)을 숫자로 정규화 |

### `api/stocks/[code]/research/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET`. Naver 증권사 종목 리포트 최근 20건 `{ data }`(600초 캐시) |

### `api/stocks/[code]/summary/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | `GET`. 투자 정보 패널과 동일업종 비교가 함께 쓰는 요약 `{ data: StockSummary }`(지표·컨센서스·같은 업종 종목, 30초 캐시, CDN 20초) |

### `auth/callback/`

| 파일 | 내용 |
| --- | --- |
| `route.ts` | OAuth 콜백 `GET`. 세션 교환 뒤 `onboarded`로 `/auth/setup`·`/auth/return`에 보낸다. 실패는 `/?error=auth` |

### `auth/return/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 클라이언트. `POST_AUTH_NEXT`를 지우고 내부 경로면 그곳으로, 아니면 `/`로 `router.replace` |

### `auth/setup/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 클라이언트. 닉네임(2~20자)을 profiles에 `onboarded=true`와 함께 쓴다. 중복(23505) 안내, 끝나면 복귀 경로로 이동 |

### `discussions/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 토론 게시판(서버). 주소 쿼리(검색어·정렬·범위·쪽 번호)를 읽고 최근 글에서 종목별 글 수를 세어(`fetchHotStocks`) `DiscussionBoard`에 넘긴다 |

### `discussions/[id]/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 글 상세(서버). posts·작성자 profiles·stocks를 읽어 빵부스러기, 종목 맥락 카드(`PostStockContext`), 본문 카드(아래 줄에 `PostLikeButtons`), 댓글(`CommentSection`)을 그린다. `generateMetadata`가 index 여부를 정하고 글이 없으면 `notFound()` |

### `indicators/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 시장지표 페이지(서버). 환율·금리·에너지·금속·해외 지수 묶음 표를 서버에서 한 번 읽어 `IndicatorBoard`에 넘긴다 |

### `industries/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 업종 랭킹(네이버 업종 79개쯤). `?tab=` gainers·losers(그 밖은 gainers), `revalidate` 60 |

### `industries/[no]/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 업종 상세. 소속 종목의 실시간 등락률(`RankingTable`), 번호가 숫자가 아니거나 없으면 `notFound()` |

### `indices/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 지수 페이지(서버). `?code=`로 고른 지수를 `IndexDashboard`에 넘긴다. `generateMetadata` 제목 `코스피 지수` 꼴 |

### `news/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 증권 뉴스(서버). 네이버 주요 뉴스 30건(`NEWS_COUNT`)을 `MarketNewsList`로 |

### `rankings/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 랭킹 허브. 거래대금·상승률·토론 핫·시총 5개씩 미리보기(`RANKING.HUB_PREVIEW_SIZE`), `revalidate` 60 |

### `rankings/float-volume/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 유동물량 대비 거래량. 뷰 v_float_volume_ranking, 유동비율 없는 종목은 빠진다 |

### `rankings/movers/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 등락률. `?tab=` gainers·losers·high_52w·low_52w(그 밖은 gainers). 상승·하락은 네이버 실시간 목록 우선 |

### `rankings/sectors/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 섹터 순위. `?tab=` weighted_change·total_value, 행은 섹터 상세로 링크. 사이드바 메뉴에서는 뺐고(`stocks.sector`가 코스닥 소속부라 업종 랭킹으로 대신했다) 주소로만 열린다 |

### `rankings/sectors/[name]/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 섹터 상세. `[name]`을 `decodeURIComponent`해 소속 종목의 오늘 등락률 |

### `rankings/trending/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 토론 핫 종목. 최근 `RANKING.TRENDING_WINDOW_HOURS`시간 글 수와 좋아요 가중 |

### `rankings/valuation/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 시총·저PER·저PBR·고ROE. `?tab=`(기본 market_cap), `revalidate` 300 |

### `rankings/volume/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 거래대금·거래량 급증. `?tab=surge`면 급증, 그 밖은 거래대금(네이버 실시간 목록 우선) |

### `search/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 통합 검색(서버). `?q=`로 stocks(이름·코드)와 posts(내용)를 ILIKE 조회(`%`·`_`·`\` 이스케이프). 글이 상한이면 `/discussions?q=`로 안내 |

### `themes/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 테마 랭킹(네이버 테마 265개쯤). `?tab=` gainers·losers, 한 쪽에 `PAGE_ROWS`(50)개씩 `?page=`로 나눈다, `revalidate` 60 |

### `themes/[no]/`

| 파일 | 내용 |
| --- | --- |
| `page.tsx` | 테마 상세. 테마 설명과 소속 종목(종목마다 편입 이유 한 줄), ETF·ETN은 뺀다. 없는 번호는 `notFound()` |

### `stocks/[code]/`

| 파일 | 내용 |
| --- | --- |
| `loading.tsx` | 종목 상세 로딩 스켈레톤 |
| `page.tsx` | 종목 상세(서버). stocks와 공식 discussion_rooms를 읽고 `StockChartSection`·`FavoriteButton`·`StockSummaryPanel`·`RecentStockTracker`·`StockDetailTabs`를 그린다. `generateMetadata` 제목 `이름 (코드)` |
