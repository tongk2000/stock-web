# 코드 지도

소스 폴더의 목록이다. 폴더마다 한 줄 설명과 그 폴더의 `CLAUDE.md`(폴더 안내)로 가는 링크가 있다. 파일 하나당 한 줄 설명(파일 표), 그 폴더에서 자주 하는 일을 어디서 찾는지, 그 폴더의 규칙은 폴더 안내에 있다. 기능에서 찾을 때는 [색인](INDEX.md)이 빠르다.

- 이 문서를 통째로 읽을 일은 없다. 폴더 이름을 알면 그 폴더의 `CLAUDE.md`를 바로 읽는다(Claude Code는 그 폴더의 파일을 읽을 때 그 폴더와 위 폴더들의 `CLAUDE.md`를 자동으로 불러온다).
- 파일을 더하거나 지우면 그 폴더 `CLAUDE.md`의 `## 파일` 표를 고친다. 파일 안의 기호와 줄 범위는 `python3 docs/outline.py <파일>`. 폴더를 새로 만들면 `CLAUDE.md`를 같이 만들고 여기에 한 줄 올린다. `python3 docs/check-index.py`가 둘 다 확인한다.
- 안내는 위에서 아래로 좁아진다: 위 안내는 여러 하위 폴더에 걸친 규칙과 어느 하위로 갈지를, 하위 안내는 그 폴더의 기호와 함정을 적는다. 파일이 한둘뿐인 폴더(`src/components/ui/`, `src/components/search/`, `src/lib/supabase/`, `src/app/` 아래 라우트 폴더, `test/lib/`, `supabase/migrations/`)는 위 폴더의 안내가 맡는다.
- 저장소 루트의 설정 파일(`package.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`, `components.json`, `vitest.config.ts`, `.env.example`)과 `public/`은 색인 검사의 범위 밖이다.

| 폴더 | 안내 |
| --- | --- |
| `src/` | [src](../src/CLAUDE.md) |
| `src/app/` | [app](../src/app/CLAUDE.md) (파일 표는 [FILES.md](../src/app/FILES.md)) |
| `src/components/` | [components](../src/components/CLAUDE.md) |
| `src/components/chart/` | [chart](../src/components/chart/CLAUDE.md) |
| `src/components/discussion/` | [discussion](../src/components/discussion/CLAUDE.md) |
| `src/components/layout/` | [layout](../src/components/layout/CLAUDE.md) |
| `src/components/market/` | [market](../src/components/market/CLAUDE.md) |
| `src/components/stock/` | [stock](../src/components/stock/CLAUDE.md) |
| `src/contexts/` | [contexts](../src/contexts/CLAUDE.md) |
| `src/hooks/` | [hooks](../src/hooks/CLAUDE.md) |
| `src/lib/` | [lib](../src/lib/CLAUDE.md) |
| `src/types/` | [types](../src/types/CLAUDE.md) |
| `test/` | [test](../test/CLAUDE.md) |
| `supabase/` | [supabase](../supabase/CLAUDE.md) |
| `stock-collector/` | [stock-collector](../stock-collector/CLAUDE.md) |
| `.github/workflows/` | [workflows](../.github/workflows/CLAUDE.md) |
| `tool/` | [tool](../tool/CLAUDE.md) |
| `.claude/skills/stock-tidy/` | 이 문서의 [아래 표](#claudeskillsstock-tidy) |

## 웹 (Next.js)

### `src/`

앱 코드의 입구. 하위 폴더 여섯(`app/`·`components/`·`lib/`·`contexts/`·`hooks/`·`types/`)을 각자 안내로 보내고, 서버·클라이언트를 나누는 법과 `src` 전체에 걸친 규칙을 적는다. [그 폴더의 안내](../src/CLAUDE.md).

### `src/app/`

App Router 라우트와 API. 홈·지수·시장지표·뉴스·검색·종목 상세·토론·랭킹(거래량·등락률·업종·테마 등) 페이지, `api/stock(s)/**`(네이버 프록시: 시세·수급·뉴스·공시·요약·호가·재무·리서치, 기업정보), `api/market/**`(시장 지수·시장지표), 인증 콜백 흐름, 루트 `layout.tsx`(Provider 순서·테마 스크립트), `sitemap.ts`·`robots.ts`. 규칙·찾는 길·파일 표는 [그 폴더의 안내](../src/app/CLAUDE.md)에 있다.

### `src/components/`

화면 부품. 디자인 규약과 여러 하위 폴더에 걸친 규칙, 어느 하위 폴더로 갈지는 [그 폴더의 안내](../src/components/CLAUDE.md)에 있고, `ui/`(카드·구역 제목·쪽 번호)·`search/`·`theme-provider.tsx`의 파일 표도 거기 있다. 하위 폴더마다 안내가 따로 있다.

| 하위(안내) | 맡는 일 |
| --- | --- |
| [`stock/`](../src/components/stock/CLAUDE.md) | 종목 상세(차트 영역·투자 정보 패널·여덟 탭·호가·재무·리서치·동일업종 비교), 랭킹 표, 검색 자동완성, 즐겨찾기, 최근 본 종목 기록 |
| [`chart/`](../src/components/chart/CLAUDE.md) | `lightweight-charts` 래퍼 `CandleChart`와 그 조각 |
| [`discussion/`](../src/components/discussion/CLAUDE.md) | 토론 게시판·종목 토론방·피드·댓글·좋아요(Supabase Realtime) |
| [`market/`](../src/components/market/CLAUDE.md) | 시장 지수·시장지표·홈 랭킹 카드·업종·테마 상위·주요 뉴스 |
| [`layout/`](../src/components/layout/CLAUDE.md) | 앱 쉘(머리·사이드바·하단 바·꼬리말), 페이지 틀, Query Provider |

### `src/lib/`

화면 없는 코드. Supabase 클라이언트(서버·브라우저), 순수 유틸(format·indicators·parsers·time), 전역 상수(`constants.ts`), 서버 전용 조회(`rankings.ts`, `market.ts`), 네이버 호출(`naver.ts`)과 그 응답 정규화(`naver-stocks.ts`: 실시간 종목 목록·업종·테마·뉴스, `market-indicators.ts`: 시장지표, `stock-summary.ts`: 요약·호가, `stock-finance.ts`: 재무·리서치), 최근 본 종목 규칙(`recent-stocks.ts`). 규칙·찾는 길·파일 표는 [그 폴더의 안내](../src/lib/CLAUDE.md)에 있다.

### `src/contexts/`

전역 상태 Provider와 그 훅(Auth·Favorites·Sidebar). 즐겨찾기 이중 저장소의 규칙이 [그 폴더의 안내](../src/contexts/CLAUDE.md)에 있다.

### `src/hooks/`

클라이언트 훅: 시장 지수·시장지표·종목 요약과 호가(TanStack Query), 오늘 캔들 폴링, 종목 탭 데이터, 검색 후보, 최근 본 종목, 차트 영역에서 떼어 낸 상태 묶음. [그 폴더의 안내](../src/hooks/CLAUDE.md).

### `src/types/`

여러 폴더가 같이 쓰는 DB 테이블·뷰의 행 타입. [그 폴더의 안내](../src/types/CLAUDE.md).

### `test/`

순수 함수(`src/lib`)의 단위 테스트(vitest). 컴포넌트·API·DB 테스트는 없다. 규칙·찾는 길·파일 표는 [그 폴더의 안내](../test/CLAUDE.md)에 있다.

## DB와 수집

### `supabase/`

DB 스키마의 원본 SQL(`migrations/`, 시간 접두 순서). 새 파일로만 바꾸고, `main`에 올리면 `apply_migrations.yml`이 운영 DB에 적용한다. 테이블·뷰·함수에서 그것을 만든 마이그레이션을 찾는 길, RLS와 머티리얼라이즈드 뷰의 함정이 [그 폴더의 안내](../supabase/CLAUDE.md)에 있다.

### `stock-collector/`

웹과 독립인 Python 수집 배치. GitHub Actions가 일봉, 기업정보·재무·WiseReport, 공매도 잔고를 서비스 롤 키로 운영 DB에 쓴다. 스크립트 → 워크플로 → 외부 소스 → 쓰는 테이블 표와 지난 실수가 [그 폴더의 안내](../stock-collector/CLAUDE.md)에 있다.

### `.github/workflows/`

GitHub Actions 일곱 개(수집 여섯, 마이그레이션 적용 하나). 일정(KST와 cron)·secret 이름의 정본인 파일 표와 워크플로를 고칠 때의 규칙이 [그 폴더의 안내](../.github/workflows/CLAUDE.md)에 있다.

## 도구와 에이전트 설정

### `tool/`

커밋 전 검사(`check.sh`), 린트 기준선(`lint-check.py`, `lint-baseline.json`), 클라우드 세션 시작 훅(`cloud-setup.sh`). [그 폴더의 안내](../tool/CLAUDE.md). 쓰는 법은 [저장소 규칙](../CLAUDE.md)의 '검사와 커밋'.

### `.claude/skills/stock-tidy/`

| 파일 | 내용 |
| --- | --- |
| `SKILL.md` | 정리 세션(`/stock-tidy`): 길어진 파일 나누기, 폴더 안내 줄이기, 낡은 문서·주석, 중복·죽은 코드. 동작은 바꾸지 않는다 |

`docs/check-index.py`(색인 검사)와 `docs/outline.py`(소스 목차)는 [문서 안내](CLAUDE.md)에 있다. `.claude/settings.json`은 시작 훅(`tool/cloud-setup.sh`), 종료 훅(색인 검사)과 허용 명령을, `.claude/settings.local.json`은 그 머신의 허용 명령을 담는다.
