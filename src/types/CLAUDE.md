# `src/types/` DB 행 타입

위: [src 입구](../CLAUDE.md) → [저장소 규칙](../../CLAUDE.md). 위 문서의 규칙은 여기서 되풀이하지 않는다.

## 이 폴더

Supabase 테이블·뷰의 행을 손으로 적은 타입이다(생성기는 쓰지 않는다). 여기에는 여러 폴더가 같이 쓰는 것만 둔다. 한 모듈만 쓰는 타입(네이버 응답, 토론 글 행 등)은 그 모듈 안에 있다: `lib/naver-stocks.ts`, `lib/market-index.ts`, `lib/discussion.ts`, `components/discussion/PostCard.tsx` 등.

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 종목·캔들 타입 | `stock.ts`의 `Stock`, `Candle`, `CandleType`, `ShortSale`, `CreditBalance` | stocks, candles, short_sales, credit_balances 테이블 |
| 랭킹 뷰 행·탭 타입 | `ranking.ts`의 `DailyChangeRow`, `LatestFinancialsRow`, `ExtremesRow`, `ValuationTab`, `MoversTab`, `VolumeTab` | 뷰 v_daily_change, v_latest_financials, v_52w_extremes. 표의 행 타입 `RankingTableRow`는 `components/stock/RankingTable.tsx`에 있다 |

## 지킬 것

- 마이그레이션으로 열을 더하거나 바꾸면 여기 타입을 같이 고친다([supabase 안내](../../supabase/CLAUDE.md)). 타입은 DB에서 만들어지지 않으니 어긋나도 `tsc`가 잡지 못한다.
- 쓰는 곳이 없어진 타입은 남겨 두지 않는다(2026-12-05 정리 때 import하는 곳이 없던 `discussion.ts`와 `RankingRow`를 지웠다).

## 파일

파일을 더하거나 지우면 이 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

| 파일 | 내용 |
| --- | --- |
| `ranking.ts` | 뷰 행(`DailyChangeRow`=v_daily_change, `LatestFinancialsRow`=v_latest_financials, `ExtremesRow`=v_52w_extremes), 탭 값(`ValuationTab`·`MoversTab`·`VolumeTab`) |
| `stock.ts` | `Stock`(stocks 테이블), `Candle`(candles 테이블의 OHLCV), `CandleType`(`daily`·`weekly`·`monthly`), `ShortSale`(short_sales), `CreditBalance`(credit_balances). `Stock.current_price`·`change_rate`는 "미구현" 주석 |
