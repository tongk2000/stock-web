# `tool/` 검사와 세션 도구

위: [저장소 규칙](../CLAUDE.md)의 '검사와 커밋'. 색인 검사(`docs/check-index.py`)와 소스 목차(`docs/outline.py`)는 [문서 안내](../docs/CLAUDE.md)에 있다.

## 이 폴더

커밋 전에 돌리는 검사와 클라우드 세션 시작 훅이다. 앱이 쓰는 코드는 없다. `.claude/settings.json`이 여기 스크립트를 훅으로 부른다(시작 훅 `cloud-setup.sh`, 종료 훅은 `docs/check-index.py --stop-hook`).

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 커밋 전 검사를 돌린다 | `check.sh` | `sh tool/check.sh`, 빌드까지는 `sh tool/check.sh build` |
| 검사 단계를 더하거나 순서를 바꾼다 | `check.sh` | 단계: tsc → 린트 → vitest → `py_compile` → 색인 검사 → (build) |
| 린트 오류가 늘었다고 실패한다 | `lint-check.py`의 `main`, `lint-baseline.json` | 새 오류는 고친다. 기준선에 넣어 통과시키지 않는다 |
| 기존 린트 오류를 고쳐 줄였다 | `lint-check.py`의 `main` | `python3 tool/lint-check.py --update` |
| 클라우드 세션의 시작 준비(커밋 작성자, `npm ci`) | `cloud-setup.sh` | `.claude/settings.json`의 `SessionStart`, [작업 기록](../docs/history/261204_클라우드-작업환경-작업기록.md) |

## 지킬 것

- `check.sh`는 하나라도 실패하면 멈추고 exit 1이다. 실패하면 커밋하지 않고 알린다.
- **린트는 기준선 방식이다.** `lint-baseline.json`은 기존 오류의 (파일, 규칙)별 개수다(줄 번호 없음). 늘어난 것만 실패로 본다. 파일을 나눠 기존 오류가 새 파일로 옮겨 가면 기준선과 어긋나 실패하니, 옮긴 파일에서 오류를 없애거나(동작이 바뀌지 않을 때만) 원래 파일에 남긴다. 기존 오류 대부분인 `react-hooks/set-state-in-effect`는 고치면 effect 동작이 바뀔 수 있어 [아직 정하지 않은 것](../docs/decisions.md#아직-정하지-않은-것)에 올라 있다.
- `cloud-setup.sh`는 `CLAUDE_CODE_REMOTE=true`일 때만 움직인다. 로컬에서는 아무것도 하지 않아야 한다. 실패해도 세션을 막지 않게 둔다.
- 스크립트는 어느 폴더에서 불러도 저장소 루트로 가서 돈다. 새 스크립트도 그렇게 쓴다.
- 새 스크립트의 머리에는 무엇을 하는지와 사용법을 주석으로 단다.

## 파일

파일을 더하거나 지우면 이 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

| 파일 | 내용 |
| --- | --- |
| `check.sh` | 타입 검사(`tsc`), 린트 기준선, 단위 테스트, 수집 스크립트 문법(`py_compile`), 색인 검사를 차례로 돌린다. 하나라도 실패하면 멈추고 exit 1. 인자 `build`를 주면 끝에 `npm run build`도 돈다. 어느 폴더에서 불러도 된다 |
| `cloud-setup.sh` | 클라우드 세션 시작 훅(`CLAUDE_CODE_REMOTE=true`일 때만): 커밋 작성자를 GitHub 계정 이메일로, lock이 바뀌었으면 `npm ci`. 로컬에서는 아무것도 하지 않는다 |
| `lint-baseline.json` | 기존 린트 오류의 (파일, 규칙)별 개수. 줄 번호는 없다. 새 오류를 여기에 넣어 통과시키지 않는다 |
| `lint-check.py` | `eslint -f json` 결과를 (파일, 규칙)별로 세어 기준선과 비교한다. 늘어난 오류만 실패로 본다. `--update`는 지금 상태를 기준선으로 다시 적는다 |
