-- ============================================================
-- 중복 인덱스 셋 제거(무료 요금제 DB 한도 0.5GB를 넘어 0.62GB가 됐다, 2026-12-07)
--
-- 셋 모두 고유 제약·기본키와 같은 열을 같은 순서로 다시 건 인덱스다. btree는 거꾸로도
-- 읽으니 `date desc`라도 고유 제약의 인덱스가 같은 조회를 맡는다.
--   - idx_candles_stock_exchange_type_date = unique (stock_code, exchange, candle_type, date)
--   - idx_short_sales_stock_date            = primary key (stock_code, date)
--   - idx_credit_balances_stock_date        = primary key (stock_code, date)
-- 날짜 범위용 idx_candles_exchange_type_date 는 선두 열이 달라 남긴다.
-- ============================================================

drop index if exists public.idx_candles_stock_exchange_type_date;
drop index if exists public.idx_short_sales_stock_date;
drop index if exists public.idx_credit_balances_stock_date;
