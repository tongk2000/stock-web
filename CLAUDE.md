@AGENTS.md

# 작업 규칙

## 찾아 들어가는 길

**소스도 문서도 통째로 읽지 않는다.** 위에서 한 단계씩 내려가 필요한 절과 기호만 읽는다. 폴더마다 `CLAUDE.md`(폴더 안내)가 있고, 그 폴더의 파일을 읽으면 그 폴더와 위 폴더들의 안내가 자동으로 따라온다. 폴더 전체 목록은 [코드 지도](docs/CODEMAP.md)의 표.

| 하려는 일 | 여기서 시작 | 그다음 |
| --- | --- | --- |
| 화면·라우트·API | [src 입구](src/CLAUDE.md) | 폴더 표에서 [app](src/app/CLAUDE.md)·[components](src/components/CLAUDE.md)(하위 `stock`·`chart`·`discussion`·`market`·`layout`마다 안내)·[lib](src/lib/CLAUDE.md)·[hooks](src/hooks/CLAUDE.md)·[contexts](src/contexts/CLAUDE.md)·[types](src/types/CLAUDE.md)를 고른다 → 그 안내의 '어디를 볼까' → 적힌 기호를 `grep -n` |
| DB 스키마·RLS·뷰 | [supabase 안내](supabase/CLAUDE.md) | '어디를 볼까'에서 테이블을 만든 마이그레이션을 찾는다 |
| 수집 배치(Python)와 일정 | [stock-collector 안내](stock-collector/CLAUDE.md) | 워크플로(일정·secret)는 [workflows 안내](.github/workflows/CLAUDE.md) |
| 검사 도구, 린트 기준선, 세션 훅 | [tool 안내](tool/CLAUDE.md) | |
| 테스트 | [test 안내](test/CLAUDE.md) | '어디를 볼까'에서 고친 함수의 테스트를 찾는다 |
| 어느 파일인지 모르는 기능·API·DB 테이블·설정값 | `grep -n '낱말' docs/INDEX.md` | 그 줄의 파일·테이블·테스트 |
| 문서를 찾거나 쓴다 | [문서 안내](docs/CLAUDE.md) | |
| 지난 작업, 왜 그렇게 됐나 | [작업 기록 색인](docs/history/README.md)의 주제 표 | 그 줄의 기록 하나 |
| 사용자가 정한 것, 일하는 방식, 아직 안 정한 것 | [결정과 일하는 방식](docs/decisions.md) | |
| 정리 세션(길어진 파일, 낡은 안내, 죽은 코드) | `.claude/skills/stock-tidy/SKILL.md` | 사용자가 `/stock-tidy`로 돌린다 |

- 소스 파일은 먼저 목차를 본다: `python3 docs/outline.py <파일> [낱말]`이 함수·컴포넌트·안쪽 핸들러의 줄 범위와 주석 첫 문장을 보여 준다(TypeScript·TSX·Python). 그 범위만 읽는다. 폴더를 주면 파일마다 줄 수와 첫 설명이 나온다.
- 큰 문서는 `grep -n '^#' <파일>`로 목차를 보고 그 절만 읽는다. [색인](docs/INDEX.md)은 grep으로 그 줄만.
- 폴더 `CLAUDE.md`는 그 폴더와 아래 폴더의 파일을 읽을 때마다 딸려 오므로 짧게 둔다(24KB를 넘으면 `check-index.py`가 실패한다). 위 폴더의 안내에는 여러 하위 폴더에 걸친 것만 두고, 한 하위 폴더의 기호와 함정은 그 폴더의 안내로 내린다. 그래도 파일 표가 길면 표를 옆의 `FILES.md`로 뺀다. `FILES.md`는 저절로 읽히지 않으니 `grep -n '낱말'`로 찾는다.
- 서브에이전트에 일을 맡길 때는 고칠 폴더와 읽을 안내(위 표의 어느 줄인지)를 프롬프트에 적는다.

## 일하는 방식

사용자가 정한 것 가운데 매번 걸리는 것만 적는다. 이유와 나머지는 [결정과 일하는 방식](docs/decisions.md)에 있다.

- **서브에이전트는 난이도에 따라 Opus와 Sonnet에 나눈다**(2026-11-22 사용자: "서브에이전트 시킬때는 난이도에 따라 오퍼스나 소넷에게 적절히 분배하고"). 띄울 때마다 `model`을 적는다(비워 두면 메인 모델을 물려받고, `fork`는 늘 메인 모델로 돈다. 그래서 `fork`는 쓰지 않는다). 설계 판단이 드는 리팩토링·까다로운 버그·동작이 얽힌 구현은 Opus, 그대로 옮기기·찾기·문서 정리·되풀이 수정은 Sonnet. 한 작업을 여럿에 나눌 때도 조각마다 따로 고른다. 서브에이전트는 커밋하지 않고, 메인이 결과를 검수해 커밋한다.
- 작업이 끝나면 묻지 않고 커밋하고 `main`에 push한다(2026-11-22 사용자: "묻지 말고 푸시하고"). 커밋은 웹(`src`·`test`), DB(`supabase`), 수집기(`stock-collector`·`.github/workflows`), 문서·도구처럼 나눌 수 있는 만큼 나눈다. `main`에 올라가면 Vercel이 운영에 배포하니, 화면·API 변경은 일이 끝났을 때 한 번에 올린다. 제품 동작·비용·정책이 걸린 것, 운영 DB의 스키마나 데이터를 바꾸는 마이그레이션은 작업 전에 묻는다.
- 커밋 전에 `git status`로 내 것이 아닌 변경을 가려 내 것만 스테이징한다. `git stash`·`reset`·`checkout --`로 남의 변경을 건드리지 않는다.
- 문서와 커밋 메시지는 한국어로 쓴다. 커밋 메시지는 기존 로그대로 `feat:`·`fix:`·`refactor:`·`docs:`·`chore:` 접두를 붙인다.
- 비밀값(Supabase 서비스 롤 키, DART·KIS 키, 액세스 토큰)은 출력하지도 저장소에 넣지도 않는다. 수집 스크립트는 서비스 롤 키로 운영 DB에 쓴다. 요청받지 않았으면 로컬에서 돌리지 않는다.
- 지켜야 할 규칙(스토리지 키 리터럴, 서비스 롤 키, 마이그레이션)은 [색인의 '지켜야 할 규칙'](docs/INDEX.md#지켜야-할-규칙)에 있다.

## 문서에 남기기

다음 에이전트는 이 세션의 대화도 메모리도 보지 못한다(다른 머신일 수도 있다). 남길 것은 저장소 문서에 남긴다. 형식과 자세한 규칙은 [문서 안내](docs/CLAUDE.md)에 있다.

| 이런 일이 있으면 | 여기를 고친다 |
| --- | --- |
| 소스 파일을 더하거나 지움 | 그 폴더 `CLAUDE.md`의 `## 파일` 표(자기 안내가 없는 작은 폴더는 위 폴더의 표, `.claude/skills/`는 [코드 지도](docs/CODEMAP.md)의 표). 새 파일의 머리에는 무엇이 들었는지 주석을 단다(`outline.py`가 그 문장을 보여 준다). 새 폴더면 `CLAUDE.md`를 만들고 코드 지도에 올린다. 한 파일이 800줄쯤을 넘으면 관심사별로 나눈다 |
| 기능·API·DB 테이블·설정값·수집 작업이 바뀜 | [색인](docs/INDEX.md)의 해당 표, 그 폴더 `CLAUDE.md`의 '어디를 볼까' |
| 마이그레이션을 더함 | [supabase 안내](supabase/CLAUDE.md)의 파일 표와 '어디를 볼까', 색인의 'DB' 표, `src/types`의 타입 |
| 동작이 바뀜 | 그 동작을 적은 문서. 바뀐 낱말로 `grep -rn '낱말' docs src/*/CLAUDE.md README.md` 해서 옛 서술이 남지 않게 한다 |
| 세션의 작업을 마침 | `docs/history/YYMMDD_주제-작업기록.md`(한 일, 결정과 이유, 해 보고 버린 것, 남은 일)를 쓰고 [작업 기록 색인](docs/history/README.md)의 주제 표와 '날짜순'에 한 줄씩 올린다. 같은 주제의 기록이 이미 있으면 거기에 더한다 |
| 사용자가 무언가를 정함(제품, 일하는 방식, 비용, 계획), 정하지 못하고 넘어감 | [결정과 일하는 방식](docs/decisions.md)에 날짜와 사용자 말로 |
| 같은 종류의 실수를 다시 함, 그 폴더의 함정을 알게 됨 | 그 폴더 `CLAUDE.md`의 '지킬 것' |
| 새 문서를 만듦 | [색인](docs/INDEX.md)의 '문서' 표에 한 줄. 색인에 없는 문서를 만들지 않는다 |

- 끝에 `python3 docs/check-index.py`로 확인한다: 모든 소스 파일이 폴더 안내의 표에, 모든 문서가 색인에, 모든 작업 기록이 작업 기록 색인에 있는지, 지금을 적는 문서의 링크와 앵커가 살아 있는지, 폴더 안내가 24KB를 넘지 않는지, 안내의 '어디를 볼까'가 적은 기호가 그 파일에 있는지.
- **색인은 작업마다, 정리는 따로.** 검사가 잡는 것은 그 작업 안에서 고친다. 세션이 끝날 때 종료 훅(`.claude/settings.json`의 `Stop`)이 이 검사를 돌려, 실패하면 실패한 줄과 함께 한 번 되돌려 보낸다. 다른 세션이 만들고 있는 파일 때문이면 그대로 두고 보고에 적는다. 판단이 드는 정리(길어진 파일 나누기, 안내 줄이기, 중복·죽은 코드)는 기능 작업 중에 벌이지 않고 정리 세션(`/stock-tidy`)에서 한다. `check-index.py`의 `NOTE:` 줄은 실패가 아니라 그 세션의 할 일이다.
- 문서 사이 링크는 상대 경로로 건다. 확인하지 못한 것은 '확인 못 함'이라고 쓴다.
- Claude 메모리에만 남기지 않는다. 메모리는 그 머신에만 있다.

## 클라우드 세션(claude.ai/code)

2026-12-04부터 이 저장소를 클라우드에서도 다룬다. 규칙은 로컬과 같다. 다른 것만 적는다(자세히는 [작업 기록](docs/history/261204_클라우드-작업환경-작업기록.md)).

- 시작 훅 `tool/cloud-setup.sh`가 커밋 작성자를 `tongk2000`의 이메일로 맞추고 `npm ci`를 돈다. push 전에 `git config user.email`을 한 번 더 본다.
- **`claude/…` 브랜치를 만들지 말고 `main`에 커밋하고 push한다.** 로컬과 같다.
- `gh`는 REST만 된다(`gh api …`). `gh pr`·`gh issue`는 GraphQL이라 403이다. 배포 확인은 `gh api repos/tongk2000/stock-web/deployments`.
- `.env.local`과 ego-browser가 없다. 개발 서버는 환경의 환경변수(`NEXT_PUBLIC_*` 셋)로 돈다. 화면을 눈으로 확인하지 못했으면 보고에 '확인 못 함'으로 적는다.
- 로컬의 Claude 메모리와 `settings.local.json`은 없다. 필요한 것은 저장소 문서에 있다.

## 검사와 커밋

- 커밋 전에 `sh tool/check.sh`를 돌린다: 타입 검사(`tsc`), 린트(기준선보다 늘어난 오류만 실패), 단위 테스트(`vitest`), 수집 스크립트 문법, 색인 검사. 실패하면 커밋하지 않고 알린다. 빌드까지 보려면 `sh tool/check.sh build`.
- 순수 함수(`src/lib`)를 고치거나 더하면 `test/`의 테스트를 같이 고치거나 더한다. 컴포넌트·API·DB는 자동 테스트가 없으니 무엇을 어떻게 확인했는지(또는 확인하지 못했는지) 보고에 적는다.
- 린트의 기존 오류는 `tool/lint-baseline.json`에 적혀 있다. 새 오류를 기준선에 넣어 통과시키지 않는다. 기존 오류를 고쳐 줄었으면 `python3 tool/lint-check.py --update`.
- **push 전에 `git config user.email`이 GitHub 계정(tongk2000)의 이메일인지 본다.** 아니면 Vercel(Hobby)이 배포를 막고 사이트는 옛 빌드에 머문다(2026-11-22에 일곱 번 연달아 막혔다). push 뒤에는 `gh api repos/tongk2000/stock-web/deployments`의 상태가 `success`인지 본다. push가 됐다고 배포된 것이 아니다.
- `supabase/migrations/**`를 올리면 `apply_migrations.yml`이 운영 DB에 적용한다. push 뒤 그 실행이 성공했는지 본다. 실패했을 때는 [supabase 안내](supabase/CLAUDE.md)의 '지킬 것'.
- 폴더마다의 `CLAUDE.md`에 구조, 지킬 불변식, 지난 실수가 있다. 그 폴더를 고치기 전에 읽는다.
