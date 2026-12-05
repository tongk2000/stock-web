# `src/components/market/` 시장 지수·지표·뉴스

위: [components 안내](../CLAUDE.md) → [src 입구](../../CLAUDE.md) → [저장소 규칙](../../../CLAUDE.md). 디자인 규약과 여러 폴더에 걸친 규칙은 components 안내에 있다. 여기서 되풀이하지 않는다.

## 이 폴더

종목 하나가 아니라 시장 전체를 보이는 부품이다: 헤더 지수 띠, 홈의 시장 지수 구역·시장지표 줄·오늘의 랭킹 카드·업종/테마 상위·주요 뉴스, 지수 페이지(`/indices`)와 시장지표 페이지(`/indicators`)의 본문. 값은 서버 페이지가 먼저 읽어 `initial`로 넘기고, 폴링은 [hooks](../../hooks/CLAUDE.md)의 `useMarketOverview`·`useMarketIndicators`가 한다. 응답 타입과 정규화는 `lib/market-index.ts`·`lib/market-indicators.ts`.

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 헤더 지수 띠(코스피·코스닥) | `IndexTicker.tsx` `TICKER_CODES` | `hooks/useMarketOverview.ts`, `/api/market/indices`. 부르는 곳 `layout/AppHeader.tsx` |
| 홈 시장 지수 구역(큰 카드 둘 + 타일 줄) | `MarketBoard.tsx` `MAIN_CODES`, `IndexCard`, `MarketBoardSkeleton`, `Sparkline.tsx`, `parts.tsx` `BreadthBar`, `InvestorFlows`, `QuoteTiles`, `MarketStatus` | `lib/market-index.ts`. 타일 줄에 환율은 없다(시장지표 줄에 있다) |
| 홈 시장지표 줄(타일), 시장지표 페이지 본문 | `IndicatorStrip.tsx` `IndicatorStrip`, `IndicatorTile`, `IndicatorTiles`, `IndicatorBoard.tsx` `IndicatorBoard`, `GroupTable`, `IndicatorRow` | `hooks/useMarketIndicators.ts`, `lib/market-indicators.ts` |
| 지수 페이지 본문·차트 | `IndexDashboard.tsx` `IndexSelector`, `QuoteSummary`, `InvestorBars`, `IndexChart.tsx` `INDICATORS`, `withLive`, `fetchCandles` | `/api/market/indices/[code]/candles`, [chart](../chart/CLAUDE.md)의 `CandleChart`(종목 차트와 같은 것) |
| 홈 오늘의 랭킹 전환 카드 | `RankingTabsCard.tsx` `RankingTabsCard` | 서버가 읽은 값을 props로 받는다(`app/page.tsx`) |
| 홈 업종·테마 상위 | `GroupTopCard.tsx` `GroupTopCard` | 행은 `lib/naver-stocks.ts` |
| 주요 뉴스 목록(홈, `/news`) | `MarketNewsList.tsx` `MarketNewsList` | `showSummary`면 요약·썸네일 |
| 장 상태 표시 | `parts.tsx` `MarketStatus` | `layout/AppHeader.tsx`, `stock/StockSummaryPanel.tsx`도 `parts.tsx`를 쓴다 |

## 지킬 것

- `IndexChart`의 `INDICATORS`는 모듈 상수로 둔다. 렌더마다 새 객체면 `CandleChart`가 차트를 다시 만든다. 지수에는 메모·공매도·신용잔고가 없으니 그 props를 넘기지 않는다([chart 안내](../chart/CLAUDE.md)).
- 같은 데이터를 여러 부품이 나눠 쓴다(헤더 지수 띠와 지수 화면, 홈 지표 줄과 지표 페이지). 새 부품도 같은 훅(같은 쿼리 키)으로 읽고 따로 `fetch`하지 않는다.
- `GroupTopCard.tsx`, `MarketNewsList.tsx`, `parts.tsx`, `Sparkline.tsx`는 `'use client'`가 없고 서버 페이지가 import한다. 훅·이벤트 핸들러를 넣지 않는다.
- 홈 랭킹 카드(`RankingTabsCard`)는 서버가 읽은 목록을 전환만 한다. 다시 받지 않는다.

## 파일

파일을 더하거나 지우면 이 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

| 파일 | 내용 |
| --- | --- |
| `GroupTopCard.tsx` | 홈의 업종·테마 상위 행 목록(`GroupTopCard`, 순위·이름·상승/하락 수·등락률). 카드 없이 행만, 서버 컴포넌트 |
| `IndexChart.tsx` | 지수 캔들 차트(일·주·월봉, `CandleChart` 재사용, 오늘 봉을 현재 값으로 맞춤) |
| `IndexDashboard.tsx` | 지수 페이지 본문: 지수 고르기, 현재 값·차트, 시세 요약, 투자자별 순매수, 등락 종목, 해외 지수·환율 |
| `IndexTicker.tsx` | 헤더 지수 띠(코스피·코스닥 값과 등락률. `extended`면 코스피200·달러/원까지, 모바일 머리가 쓴다) |
| `IndicatorBoard.tsx` | 시장지표 페이지 본문: 대표 지표 타일 줄 + 묶음별(환율·금리·에너지·금속·미국 지수·아시아·유럽 지수) 표. `useMarketIndicators`로 1분마다 갱신 |
| `IndicatorStrip.tsx` | 시장지표 요약 타일: 홈 줄 `IndicatorStrip`(폴링)과 상태 없는 `IndicatorTile`·`IndicatorTiles` |
| `MarketBoard.tsx` | 홈 시장 지수 구역(코스피·코스닥 카드, 코스피200·해외 지수·환율 타일)과 스켈레톤 |
| `MarketNewsList.tsx` | 증권 주요 뉴스 행 목록(`MarketNewsList`, 원문은 새 창, `showSummary`면 요약·썸네일). 카드 없이 행만, 서버 컴포넌트 |
| `parts.tsx` | 지수 화면의 작은 부품: 장 상태, 등락 종목 막대, 투자자별 순매수, 지수 타일 |
| `RankingTabsCard.tsx` | 홈 '오늘의 랭킹' 카드(`RankingTabsCard`, `RankingTabList`): 서버가 읽은 목록 여럿(거래대금·인기·상승·하락)을 작은 전환 버튼으로 바꿔 보인다. 다시 받지 않는다 |
| `Sparkline.tsx` | 장중 추이 SVG 선 그래프(가로축은 정규장 전체, 전일 종가 기준선) |
