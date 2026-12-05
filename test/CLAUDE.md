# `test/` 단위 테스트

위: [저장소 규칙](../CLAUDE.md). 위 문서의 규칙은 여기서 되풀이하지 않는다.

## 이 폴더

`src/lib/`의 순수 함수를 vitest로 검사한다(`npm test`, 설정은 루트 `vitest.config.ts`). 소스 경로를 따라 `test/lib/format.test.ts`처럼 둔다. 컴포넌트·훅·API 라우트·DB(Supabase)·수집 배치는 자동 테스트가 없다. 그쪽을 고치면 무엇을 어떻게 확인했는지 보고에 적는다. 전체 검사는 저장소 루트에서 `sh tool/check.sh`.

테스트하지 않는 `src/lib/` 파일: `naver.ts`의 `fetchNaverJson`(네트워크), `naver-stocks.ts`·`market-indicators.ts`·`stock-summary.ts`·`stock-finance.ts`의 `fetch*`(네트워크. 같은 파일의 `parse*` 등 순수 함수는 테스트한다), `post-reactions.ts`(Supabase 클라이언트), `rankings.ts`(Supabase 조회), `query-client.ts`, `utils.ts`, `supabase/client.ts`·`supabase/server.ts`.

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| KRX·NXT 일봉 합치기를 고친다 | `lib/candles.test.ts`의 `mergeCandles` | 소스 `src/lib/candles.ts` |
| 차트 숫자 표기·legend·인포바·툴팁 HTML을 고친다 | `lib/chart-format.test.ts`의 `formatAxisPrice`, `shortLegend`, `buildInfoBarHtml`, `buildTooltipHtml` | 소스 `src/lib/chart-format.ts` |
| 차트 패널 높이 계산을 고친다 | `lib/chart-layout.test.ts`의 `calcPaneLayout`, `legendTops` | 소스 `src/lib/chart-layout.ts` |
| 저장된 설정 병합을 고친다 | `lib/stored-settings.test.ts`의 `mergeStoredSettings` | 소스 `src/lib/stored-settings.ts` |
| 금액·퍼센트·상대 시각 표기를 고친다 | `lib/format.test.ts`의 `formatKRWCompact`, `formatRelativeTime` | 소스 `src/lib/format.ts` |
| 보조지표나 주봉·월봉 묶기를 고친다 | `lib/indicators.test.ts`의 `aggregateCandles`, `calcRSI` | 소스 `src/lib/indicators.ts` |
| 차트 공매도·신용잔고 점 집계를 고친다 | `lib/short-credit.test.ts`의 `alignShortSales`, `alignCreditBalances`, `candleGroupKey` | 소스 `src/lib/short-credit.ts` |
| Naver 응답 문자열 파싱을 고친다 | `lib/parsers.test.ts`의 `parseKrwAmount`, `parseInt0` | 소스 `src/lib/parsers.ts` |
| KST 날짜·주말 판정을 고친다 | `lib/time.test.ts`의 `kstToday`, `isKstWeekend` | 소스 `src/lib/time.ts` |
| 시장 지수 응답 정규화를 고친다 | `lib/market-index.test.ts`의 `parseIndexQuote`, `parseIndexIntegration`, `downsample` | 소스 `src/lib/market-index.ts`. `fetchMarketOverview`·`fetchIndexCandles`(네트워크)는 테스트하지 않는다 |
| 네이버 실시간 종목 목록·업종·테마·뉴스 정규화, 랭킹 표 행 변환을 고친다 | `lib/naver-stocks.test.ts`의 `parseLiveStock`, `parseStockGroup`, `parseMarketNews`, `liveToRankingRows` | 소스 `src/lib/naver-stocks.ts` |
| 시장지표 묶음 정의·응답 정규화를 고친다 | `lib/market-indicators.test.ts`의 `INDICATOR_GROUPS`, `indicatorRequest`, `toIndicatorQuote`, `buildGroups`, `pickSummary`, `formatTradedAt` | 소스 `src/lib/market-indicators.ts` |
| 최근 본 종목 목록·자동완성 순서를 고친다 | `lib/recent-stocks.test.ts`의 `addRecentStock`, `parseRecentStocks`, `rankStockSuggestions` | 소스 `src/lib/recent-stocks.ts` |
| 종목 요약·호가·컨센서스 계산을 고친다 | `lib/stock-summary.test.ts`의 `parseStockSummary`, `parsePeer`, `parseKrwText`, `parseOrderBook`, `rangePosition`, `upsidePercent`, `recommLabel`, `formatKrwUnits` | 소스 `src/lib/stock-summary.ts` |
| 종목 재무·리서치 정규화를 고친다 | `lib/stock-finance.test.ts`의 `parseFinance`, `parseResearch`, `researchUrl` | 소스 `src/lib/stock-finance.ts` |
| 토론 아바타·종목별 글 수를 고친다 | `lib/discussion.test.ts`의 `avatarInitial`, `hashIndex`, `countPostsByStock` | 소스 `src/lib/discussion.ts` |
| 쪽 번호 줄·게시판 주소 쿼리를 고친다 | `lib/pagination.test.ts`의 `paginationItems`, `parsePage`, `lib/discussion.test.ts`의 `boardHref`, `parseBoardParams` | 소스 `src/lib/pagination.ts`, `src/lib/discussion.ts` |
| 종목코드 검증을 고친다 | `lib/naver.test.ts`의 `isStockCode` | 소스 `src/lib/naver.ts` |
| Supabase 조인 결과 정규화를 고친다 | `lib/supabase/normalize.test.ts`의 `firstOrNull` | 소스 `src/lib/supabase/normalize.ts` |
| 스토리지 키 리터럴을 건드린다 | `lib/constants.test.ts`의 `STORAGE_KEYS` | 바꾸면 기존 사용자의 저장소 값이 사라진다. 저장소 규칙 참고 |
| 새 순수 함수에 테스트를 붙인다 | `lib/format.test.ts`(본보기) | 소스 경로를 따라 `test/` 아래에 `*.test.ts`로 만든다 |

## 지킬 것

- 순수 함수만 테스트한다. `next/cache`·`fetch`·Supabase에 묶인 것은 mock으로 억지로 끼우지 않고 건너뛴다(위 목록).
- 시간에 기대는 함수는 `vi.useFakeTimers()`와 `vi.setSystemTime()`으로 고정하고 `afterEach`에서 `vi.useRealTimers()`로 되돌린다. 실행 환경의 시간대에 기대는 출력(`toLocaleDateString`)은 `process.env.TZ`를 테스트 안에서 고정한다.
- 소스 동작을 바꾸면 테스트를 같이 고친다. 테스트를 고쳐 통과시키기 전에 바꾼 동작이 의도인지 확인한다.
- 버그로 보이는 동작을 지금 동작대로 굳히는 테스트를 쓰지 않는다. 소스를 고치거나 보고에 적는다.
- `src/lib/`의 새 순수 함수는 경계값(빈 배열, 0, null, 음수, KST 자정, 주 경계)을 넣는다.
- 테스트 파일은 `vitest`에서 `describe`·`it`·`expect`를 직접 import한다(전역 설정 없음). 소스는 `@/` 별칭으로 import한다.
- `test/**/*.test.ts`만 돈다(`vitest.config.ts`의 `include`). 도우미 파일을 두려면 `.test.ts`로 끝나지 않게 한다.

## 파일

파일을 더하거나 지우면 이 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

### `lib/`

| 파일 | 내용 |
| --- | --- |
| `candles.test.ts` | `mergeCandles`: 빈 배열, NXT 없는 날은 KRX 그대로, 같은 날은 고가 max·저가 min·거래량 합·시가 종가는 KRX |
| `chart-format.test.ts` | 차트 숫자 표기, 축 가격, 공매도·신용·RSI legend 문구, 기본·인포바·툴팁 HTML(MA·BB·메모 유무) |
| `chart-layout.test.ts` | 패널 높이 계산(서브 패널 없음, 범위 안은 그대로, 넘치면 비율로 줄여 가격 패널 최소 높이 확보), legend 위치 |
| `constants.test.ts` | `STORAGE_KEYS` 리터럴(`RECENT_STOCKS` 포함)이 바뀌지 않았는지 고정 |
| `discussion.test.ts` | 아바타 글자(공백·기호·이모지), 해시로 색 칸 고르기, 종목별 글 수 세기(동률은 최근 글 먼저), 게시판 주소 쿼리 읽기·만들기 |
| `format.test.ts` | 상대 시각, 원화 축약, 퍼센트, 천단위, 부호 숫자 표기와 등락 색 클래스 |
| `indicators.test.ts` | 이동평균·볼린저밴드·RSI·OBV, 일봉의 주봉·월봉 집계(주·월·연 경계) |
| `market-index.test.ts` | 지수 시세·요약(수급, 등락 종목 수)·분봉·일봉 응답 정규화, 점 줄이기(`downsample`), 지수 코드 검사 |
| `market-indicators.test.ts` | 시장지표 묶음 정의, 조회 경로(`indicatorRequest`), 응답 정규화, 묶기, 요약 고르기, 기준 시각 표기 |
| `naver-stocks.test.ts` | 실시간 종목 한 줄·업종·테마·주요 뉴스 정규화, 랭킹 표 행 변환(`liveToRankingRows`) |
| `naver.test.ts` | 종목코드 6자리 검증(`isStockCode`) |
| `pagination.test.ts` | 전체 쪽 수, 주소의 쪽 번호 다듬기, 쪽 번호 줄의 칸(처음·가운데·끝, 건너뜀) |
| `parsers.test.ts` | Naver 응답 문자열의 정수·실수·소수·원화 단위 파싱 |
| `recent-stocks.test.ts` | 최근 본 종목 추가(앞으로 이동·상한), localStorage 문자열 파싱, 자동완성 순서 |
| `short-credit.test.ts` | 공매도·신용잔고 행 정규화(문자열 numeric), 일·주·월봉 점 맞추기(빈 날, null, 거래량 0), 주봉 묶음 키(`candleGroupKey`는 `lib/indicators`에서 가져온다) |
| `stock-finance.test.ts` | 재무 응답의 기간·항목 정규화, 리서치 목록 정규화, 리포트 원문 주소 |
| `stock-summary.test.ts` | 종목 요약·동일업종·호가 정규화, 금액 문자열 파싱, 범위 위치·괴리율·투자의견·금액 표기 |
| `stored-settings.test.ts` | 저장 설정 병합: 비었거나 깨진 JSON은 기본값, 없는 키는 기본값으로 채움, 저장값이 기본값을 덮음 |
| `time.test.ts` | KST 날짜·주말 판정(자정 경계), 체결일 문자열 정리 |

### `lib/supabase/`

| 파일 | 내용 |
| --- | --- |
| `normalize.test.ts` | 조인 결과 단일 객체·배열·null 정규화(`firstOrNull`) |
