# `src/` 앱 코드의 입구

위: [저장소 규칙](../CLAUDE.md). 위 문서의 규칙은 여기서 되풀이하지 않는다.

## 이 폴더

`src` 바로 아래에는 파일이 없고 하위 폴더 여섯 개뿐이다. 폴더마다 안내가 있으니 거기로 간다. 이 문서는 어느 폴더로 갈지와 `src` 전체에 걸친 규칙만 적는다.

| 폴더 | 역할 | 안내 |
| --- | --- | --- |
| `app/` | 라우트(페이지), Route Handler(`api/**`, `auth/callback`), 루트 레이아웃, sitemap·robots | [app](app/CLAUDE.md) |
| `components/` | 화면 부품. `layout/`(앱 쉘), `market/`·`stock/`·`chart/`·`discussion/`(각자 안내가 있다), `search/`, `ui/`, `theme-provider.tsx` | [components](components/CLAUDE.md) |
| `lib/` | 외부 API 어댑터(`supabase/`, `naver.ts`와 네이버 응답을 정규화하는 모듈들), 순수 유틸, 상수(`constants.ts`), 랭킹 쿼리 | [lib](lib/CLAUDE.md) |
| `contexts/` | 전역 상태 Provider와 그 훅(Auth·Favorites·Sidebar) | [contexts](contexts/CLAUDE.md) |
| `hooks/` | 재사용 클라이언트 훅, 큰 컴포넌트에서 떼어 낸 상태 묶음 | [hooks](hooks/CLAUDE.md) |
| `types/` | 여러 폴더가 같이 쓰는 DB 테이블·뷰의 행 타입 | [types](types/CLAUDE.md) |

서버와 클라이언트는 이렇게 나눈다.

- 서버 컴포넌트가 기본이다. `app/**/page.tsx`가 데이터를 읽고(`lib/supabase/server.ts`, `cookies()` 기반 세션) 메타데이터를 만든 뒤, 상호작용이 필요한 하위 트리만 클라이언트 컴포넌트에 넘긴다.
- 클라이언트 컴포넌트(`'use client'`)는 실시간 UI, 폼, 차트, 전역 Context, 훅이다. 브라우저에서는 `lib/supabase/client.ts`의 싱글톤을 쓴다.
- TanStack Query의 `QueryProvider`는 루트 레이아웃에서 헤더까지 감싼다. `useQuery`는 같은 데이터를 여러 컴포넌트가 같은 쿼리 키로 나눠 쓸 때만 쓴다(시장 지수·시장지표·종목 요약과 호가·지수 차트. 목록은 [hooks 안내](hooks/CLAUDE.md)). 나머지 데이터는 `useEffect`로 읽는다.

## 어디를 볼까

코드를 어디에 두고 어디서 찾는지다. 기호까지는 그 폴더의 안내가 적는다.

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 페이지·주소·API 라우트·메타데이터·인증 흐름 | [app 안내](app/CLAUDE.md) | 라우트 폴더마다의 파일 표는 `app/FILES.md` |
| 화면 부품을 고치거나 더한다, 디자인 규약 | [components 안내](components/CLAUDE.md) | 종목 상세·랭킹 표는 `stock/`, 차트는 `chart/`, 토론은 `discussion/`, 지수·지표·뉴스는 `market/`, 머리·메뉴는 `layout/` |
| 네이버·Supabase에서 값을 읽는다, 포맷·파싱·지표 계산, 상수 | [lib 안내](lib/CLAUDE.md) | 순수 함수는 `test/`에 테스트가 있다 |
| 로그인 상태, 즐겨찾기, 모바일 사이드바 | [contexts 안내](contexts/CLAUDE.md) | `useAuth`, `useFavorites`, `useSidebar` |
| 폴링·검색 후보·최근 본 종목·오늘 캔들 같은 훅 | [hooks 안내](hooks/CLAUDE.md) | |
| 테마(light/dark/system) 바꾸기 | `components/theme-provider.tsx`의 `useTheme`, `ThemeProvider` | `contexts/`가 아니라 `components/`에 있다. 플래시 방지는 app 안내 |
| DB 행 타입 | [types 안내](types/CLAUDE.md) | 열이 바뀌면 [supabase 안내](../supabase/CLAUDE.md)와 같이 |
| 스토리지 키·상수를 바꾼다 | `lib/constants.ts`의 `STORAGE_KEYS` | [lib 안내](lib/CLAUDE.md) |

## 지킬 것

- 페이지는 서버 컴포넌트로 둔다. `'use client'`는 정말 필요한 가장 작은 컴포넌트에만 붙인다. 지금 `app/` 아래에서 `'use client'`인 페이지는 `auth/return`과 `auth/setup`뿐이다.
- 코드를 둘 곳: 화면은 `components/`, 조회·계산은 `lib/`(순수 함수는 테스트와 함께), 여러 컴포넌트가 쓰는 상태·effect는 `hooks/`, 앱 전체가 나눠 쓰는 상태는 `contexts/`, 라우트·API는 `app/`. 한 파일이 800줄쯤을 넘기 전에 이 기준으로 나눈다.
- `STORAGE_KEYS`의 값(`vite-ui-theme`, `stock-favorites`, `stock-indicators`, `post-auth-next`, `stock-recent`)은 이미 배포된 사용자의 브라우저에 박혀 있다. 리터럴을 바꾸지 않는다. 상수 이름만 정리한다.
- 클라이언트에 `SUPABASE_SERVICE_ROLE_KEY`를 쓰지 않는다. 실시간 구독은 `useEffect` cleanup에서 `supabase.removeChannel(...)`로 푼다.
- 쓰는 곳이 없어진 파일·export는 남겨 두지 않는다. 지우기 전에 `grep -rn '이름' src test`로 확인한다.

## 파일

`src` 바로 아래에는 파일이 없다. 파일 표는 폴더마다의 안내에 있다(`app/`은 [app/FILES.md](app/FILES.md)).
