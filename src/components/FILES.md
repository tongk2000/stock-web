# `src/components/` 파일 표

위: [폴더 안내](CLAUDE.md). 폴더 안내에서 뺀 파일 표다. 파일을 더하거나 지우면 여기를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

## 파일

| 파일 | 내용 |
| --- | --- |
| `theme-provider.tsx` | `ThemeProvider`·`useTheme`. `<html>`에 `light`·`dark` 클래스, 선택은 localStorage |

### `chart/`

| 파일 | 내용 |
| --- | --- |
| `CandleChart.tsx` | 캔들 차트: 거래량·RSI·OBV·공매도 비중·신용잔고율 패널(`PANE_KEYS` 순서로 쌓임), MA·BB 오버레이, 툴팁, 모바일 제스처 |

### `discussion/`

| 파일 | 내용 |
| --- | --- |
| `CommentSection.tsx` | 글 하나의 댓글·답글(아바타 행, 답글은 세로선 안), 입력 줄, 실시간 INSERT·DELETE |
| `DiscussionBoard.tsx` | 토론 게시판 본문: 글쓰기 입구, 최신·인기와 전체·관심 종목 전환, 검색, 피드, 옆 단(글이 많은 종목, 관심 종목 토론방, 이용 안내) |
| `DiscussionFeed.tsx` | 토론 글 피드(검색어·정렬·종목 거르기·개수 제한, 쪽 번호). 게시판·홈이 같이 쓴다 |
| `DiscussionSearchForm.tsx` | `/discussions?q=` 검색 폼 |
| `DiscussionSection.tsx` | 종목 토론방: 글쓰기 상자, 글 행(아바타·조작 줄·'자세히' 링크), 좋아요·싫어요, 댓글 펼치기, 쪽 번호, 실시간 |
| `HomeDiscussion.tsx` | 홈 토론 구역: 관심 종목 글과 전체 최근 글 전환(둘 다 미리보기) |
| `parts.tsx` | 토론 공용 부품: `Avatar`(닉네임 첫 글자·색), `AuthorLine`, `ProBadge`, `StockChip`, `PostStats` |
| `PostCard.tsx` | 토론글 목록의 한 행(`PostCard`), 목록 카드(`PostList`, `PostListSkeleton`), 피드 select `POST_CARD_SELECT` |
| `PostComposer.tsx` | 게시판 글쓰기: 종목 고르기(검색, 관심·최근 본 종목) → 내용 → 그 종목 공식 토론방에 등록 |
| `PostLikeButtons.tsx` | 글 상세 본문 카드 아래 줄의 좋아요·싫어요·댓글 수, 실시간 카운트 |
| `PostStockContext.tsx` | 글 상세 맨 위 종목 맥락 카드(종목명·코드·시장, `useStockSummary`의 현재가·등락, 종목 토론방으로) |

### `layout/`

| 파일 | 내용 |
| --- | --- |
| `AppHeader.tsx` | 상단 머리: 데스크톱은 브랜드·검색·지수 띠·계정(고정), 모바일은 두 줄(브랜드·장 상태 / 가로로 미는 지수 띠). `Brand` |
| `BottomBar.tsx` | 모바일 하단 바(검색, 메뉴). 키보드가 오르면 위로 이동 |
| `LeftNav.tsx` | 사이드바: 묶음 메뉴(`navGroups`: 홈 / 시장 / 랭킹 / 커뮤니티), 관심 종목, 최근 본 종목(`useRecentStocks`, 지우기 버튼), 테마. 모바일은 드로어(브랜드·계정 포함) |
| `PageShell.tsx` | 페이지 본문 틀 `PageShell`(폭·여백)과 제목 줄 `PageHeader` |
| `query-provider.tsx` | `QueryClientProvider`와 DevTools. 시장 지수·시장지표·종목 요약·호가 쿼리가 쓴다 |
| `SiteFooter.tsx` | 본문 아래 안내 한 줄(시세 지연, 투자 참고용) |

### `market/`

| 파일 | 내용 |
| --- | --- |
| `IndexChart.tsx` | 지수 캔들 차트(일·주·월봉, `CandleChart` 재사용, 오늘 봉을 현재 값으로 맞춤) |
| `IndexDashboard.tsx` | 지수 페이지 본문: 지수 고르기, 현재 값·차트, 시세 요약, 투자자별 순매수, 등락 종목, 해외 지수·환율 |
| `GroupTopCard.tsx` | 홈의 업종·테마 상위 행 목록(`GroupTopCard`, 순위·이름·상승/하락 수·등락률). 카드 없이 행만, 서버 컴포넌트 |
| `IndexTicker.tsx` | 헤더 지수 띠(코스피·코스닥 값과 등락률. `extended`면 코스피200·달러/원까지, 모바일 머리가 쓴다) |
| `IndicatorBoard.tsx` | 시장지표 페이지 본문: 대표 지표 타일 줄 + 묶음별(환율·금리·에너지·금속·미국 지수·아시아·유럽 지수) 표. `useMarketIndicators`로 1분마다 갱신 |
| `IndicatorStrip.tsx` | 시장지표 요약 타일: 홈 줄 `IndicatorStrip`(폴링)과 상태 없는 `IndicatorTile`·`IndicatorTiles` |
| `MarketBoard.tsx` | 홈 시장 지수 구역(코스피·코스닥 카드, 코스피200·해외 지수·환율 타일)과 스켈레톤 |
| `MarketNewsList.tsx` | 증권 주요 뉴스 행 목록(`MarketNewsList`, 원문은 새 창, `showSummary`면 요약·썸네일). 카드 없이 행만, 서버 컴포넌트 |
| `parts.tsx` | 지수 화면의 작은 부품: 장 상태, 등락 종목 막대, 투자자별 순매수, 지수 타일 |
| `RankingTabsCard.tsx` | 홈 '오늘의 랭킹' 카드(`RankingTabsCard`, `RankingTabList`): 서버가 읽은 목록 여럿(거래대금·인기·상승·하락)을 작은 전환 버튼으로 바꿔 보인다. 다시 받지 않는다 |
| `Sparkline.tsx` | 장중 추이 SVG 선 그래프(가로축은 정규장 전체, 전일 종가 기준선) |

### `search/`

| 파일 | 내용 |
| --- | --- |
| `SearchForm.tsx` | `/search?q=` 검색 폼 |

### `stock/`

| 파일 | 내용 |
| --- | --- |
| `CompanyInfoSection.tsx` | 기업정보 탭 |
| `DisclosureSection.tsx` | 공시 탭 |
| `FavoriteButton.tsx` | 종목 즐겨찾기 토글(이름 있는 export) |
| `FavoriteStockPrices.tsx` | 홈 관심 종목 시세 카드(DB 일봉, 30초 폴링) |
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
| `StockChartSection.tsx` | 차트 영역: 현재가, 거래소·봉 탭, 지표 설정, 공매도·신용잔고 조회, 메모 모달 |
| `StockDetailTabs.tsx` | 종목 상세 하단 탭 컨테이너(여덟 탭: 기업정보·재무·시세·토론방·뉴스·공시·리서치·수급현황) |
| `StockSearch.tsx` | 헤더·하단바 검색 입력. 종목 자동완성(`useStockSuggestions`, ↑↓·Enter·Esc), 고르지 않으면 `/search` |
| `StockSummaryPanel.tsx` | 종목 상세 차트 아래 '투자 정보' 카드(범위 막대, 컨센서스, 핵심 지표)와 `StockSummarySkeleton`. `useStockSummary` |
| `TabStatus.tsx` | 탭의 로딩·에러·빈 상태, `toneClass`, `signed` |

### `ui/`

| 파일 | 내용 |
| --- | --- |
| `button.tsx` | shadcn `Button`·`buttonVariants`(`@base-ui/react`) |
| `card.tsx` | `Card`(`cardClass`), 구역 제목 `SectionHeader`, 빈 상태 `EmptyState` |
| `pagination.tsx` | 쪽 번호 줄 `Pagination`(링크 `hrefFor` 또는 버튼 `onPageChange`). 쪽이 하나면 그리지 않는다 |
