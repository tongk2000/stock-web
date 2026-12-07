# `.github/workflows/` GitHub Actions

위: [저장소 규칙](../../CLAUDE.md). 스크립트 쪽 규칙(요청 간격, upsert, 재시도)은 [stock-collector 안내](../../stock-collector/CLAUDE.md), 마이그레이션 쪽은 [supabase 안내](../../supabase/CLAUDE.md)에 있다.

## 이 폴더

운영 DB를 바꾸는 자동 실행 일곱 개다: 수집 여섯(`collect_*.yml`)과 마이그레이션 적용 하나(`apply_migrations.yml`). 웹 배포는 여기 없다(Vercel이 `main` push를 받아 배포한다). 일정과 secret의 정본은 이 문서의 파일 표다. 다른 문서는 여기를 가리킨다.

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 수집 시각을 바꾼다 | 그 워크플로의 `on.schedule.cron` | cron은 UTC다(KST − 9시간). 정각·30분을 피한다 |
| 스크립트에 환경 변수를 더한다 | 그 워크플로 단계의 `env:` | secret은 저장소 Settings에서 사용자가 넣는다. 이름을 아래 표와 [색인의 '환경 변수'](../../docs/INDEX.md#환경-변수)에 올린다 |
| 수집 스크립트를 더한다 | 가장 비슷한 `collect_*.yml`을 본보기로 새 파일 | [색인의 '자주 하는 작업'](../../docs/INDEX.md#자주-하는-작업) |
| 오래 걸려 제한에 걸린다 | `collect_financials.yml`의 `strategy.matrix`, `timeout-minutes` | 조각 나누기는 스크립트의 `--shard`·`--shards` |
| 수동 실행의 모드 입력 | `collect_short_balances.yml`, `collect_kis_flows.yml`의 `workflow_dispatch.inputs.mode` | |
| 마이그레이션 적용이 실패했다 | `apply_migrations.yml` | [supabase 안내](../../supabase/CLAUDE.md)의 '지킬 것' |
| 실행 결과를 본다 | `gh api repos/tongk2000/stock-web/actions/runs?per_page=10` | 클라우드 세션의 `gh`는 REST만 된다 |

## 지킬 것

- **워크플로를 `main`에 올리면 그대로 운영에 쓰인다.** 로컬에서 돌려 볼 수 없으니 바꾼 뒤에는 다음 실행(또는 사용자의 수동 실행)의 결과를 본다. 일정·secret·대상 DB를 바꾸는 것은 작업 전에 묻는다.
- **secret은 이름만 쓴다.** 값을 로그에 찍는 단계(`echo`, `env` 덤프)를 넣지 않는다. 스크립트가 읽지 않는 secret은 단계에 넘기지 않는다(2026-12-05 정리 때 `collect_candles.yml`에서 쓰이지 않던 `DART_API_KEY`를 뺐다).
- **예약 실행은 몇 시간씩 밀린다**(2026-11-26~12-03 일봉은 다음 날 새벽이나 장중에 돌았다). 시각에 기대는 로직은 스크립트가 스스로 날짜를 확인한다([stock-collector 안내](../../stock-collector/CLAUDE.md)).
- **Python은 3.10, 의존성은 `stock-collector/requirements.txt`**(pip 캐시 키이기도 하다). 버전을 올리면 일곱 파일을 같이 본다.
- 모든 워크플로에 `workflow_dispatch`(수동 실행)를 둔다.
- `apply_migrations.yml`은 `supabase db push --remote --yes`다. `--yes`가 없으면 확인을 물어 CI가 멈춘다(2026-11-22).

## 파일

파일을 더하거나 지우면 이 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다. 시각은 KST, 괄호 안은 cron(UTC)이다.

| 파일 | 무엇을 돌리나, 언제, 어떤 secret |
| --- | --- |
| `apply_migrations.yml` | `supabase/migrations/**`가 바뀐 `main` push에서 돈다. Supabase CLI 3.2.0 고정 설치 → `supabase link` → `supabase db push --remote --yes`. secret: `SUPABASE_ACCESS_TOKEN`(없으면 실패), `SUPABASE_PROJECT_REF`, `SUPABASE_URL`(ref가 없을 때 URL에서 뽑는다) |
| `db_size.yml` | 수동 실행만. 읽기 전용으로 DB 전체 크기(`supabase inspect db db-stats`)와 테이블별 크기·행 수(`table-stats`)를 로그에 찍는다. secret은 `apply_migrations.yml`과 같다 |
| `collect_candles.yml` | 평일 16:17(`17 7 * * 1-5`). `collect_candles.py` 다음 `calculate_ratios.py`. secret: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |
| `collect_company_info.yml` | 매주 월 09:13(`13 0 * * 1`). `collect_company_info.py`. secret: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DART_API_KEY` |
| `collect_financials.yml` | 매주 월 10:23(`23 1 * * 1`). `collect_financials.py --shard 0~3 --shards 4`를 matrix 4개로 동시에, 제한 240분. secret: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DART_API_KEY` |
| `collect_kis_flows.yml` | 평일 18:37(`37 9 * * 1-5`, daily). 수동 실행은 `mode` 입력(daily·backfill). `collect_kis_flows.py --mode …`, 제한 120분. secret: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `KIS_APP_KEY`, `KIS_APP_SECRET` |
| `collect_short_balances.yml` | 평일 18:13(daily, `13 9 * * 1-5`)과 20:07(retry, `7 11 * * 1-5`). 수동 실행은 `mode` 입력(daily·retry·backfill). `collect_short_balances.py --mode …`. secret: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |
| `collect_wisereport.yml` | 매주 월 12:07(`7 3 * * 1`). `collect_wisereport.py`. secret: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |
