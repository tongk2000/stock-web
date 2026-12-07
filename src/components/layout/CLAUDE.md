# `src/components/layout/` 앱 쉘

위: [components 안내](../CLAUDE.md) → [src 입구](../../CLAUDE.md) → [저장소 규칙](../../../CLAUDE.md). 디자인 규약과 여러 폴더에 걸친 규칙은 components 안내에 있다. 여기서 되풀이하지 않는다.

## 이 폴더

모든 페이지를 감싸는 틀이다. 머리(`AppHeader`), 사이드바·모바일 드로어(`LeftNav`), 모바일 하단 바(`BottomBar`), 꼬리말(`SiteFooter`), TanStack Query Provider는 `app/layout.tsx`가 한 번 놓는다. 페이지 본문 틀 `PageShell`·`PageHeader`는 페이지마다 부른다.

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 머리(브랜드, 검색, 지수 띠, 계정, 모바일 두 줄) | `AppHeader.tsx` `Brand`, `AccountButton`, `MobileMarketStatus` | 지수 띠는 `market/IndexTicker.tsx`. 계정은 데스크톱은 헤더, 모바일은 드로어 |
| 메뉴를 더하거나 옮긴다, 선택 표시 | `LeftNav.tsx` `navGroups`, `activeNavHref` | 묶음: 홈 / 시장 / 랭킹 / 커뮤니티. 그 아래 관심 종목·최근 본 종목 |
| 사이드바의 관심 종목·최근 본 종목, 테마 고르기 | `LeftNav.tsx` `themeOptions` | `contexts/FavoritesContext.tsx`, `hooks/useRecentStocks.ts`, `components/theme-provider.tsx` |
| 모바일 드로어 열고 닫기 | `LeftNav.tsx` | `contexts/SidebarContext.tsx` `useSidebar` |
| 모바일 하단 바(검색, 메뉴 단추, 키보드 위로 올리기, 스크롤로 숨김, 입력 중엔 늘 보임) | `BottomBar.tsx` `keyboardOffset`, `measureForAWhile`, `focused` | `hooks/useScrollAtTop.ts`, `--bottom-bar-height`(`app/globals.css`) |
| 페이지 틀과 제목 줄 | `PageShell.tsx` `PageShell`, `PageHeader` | 디자인 규약(components 안내) |
| 꼬리말 | `SiteFooter.tsx` | |
| Query Provider(쿼리 기본값, DevTools) | `query-provider.tsx` | 쓰는 훅은 [hooks 안내](../../hooks/CLAUDE.md) |
| 배치와 Provider 순서 | `app/layout.tsx` | [app 안내](../../app/CLAUDE.md) |

## 지킬 것

- 높이·폭 약속: `AppHeader`(데스크톱) `h-14` = `LeftNav` `sm:top-14`, `AppHeader`의 브랜드 칸 `w-60` = `LeftNav` `sm:w-60`, `BottomBar`의 전체 높이 = `<body>`의 아래 패딩 = `--bottom-bar-height`(`app/globals.css`: 위 여백 8px + 입력 줄 48px + `--bottom-bar-pad`. `--bottom-bar-pad`는 홈 인디케이터만큼, 없어도 16px). 한쪽을 바꾸면 짝도 바꾼다.
- **메뉴는 묶음으로 둔다**(`LeftNav`의 `navGroups`: 홈 / 시장 / 랭킹 / 커뮤니티, 그 아래 관심 종목·최근 본 종목). 2026-12-04 사용자: "메뉴가 전반적으로 구조가 잘 잡힌 모양새가 아니야". 전에는 홈·지수·시장지표·랭킹(하위에 업종·테마·토론 핫까지)·뉴스·토론방이 한 줄로 섞여 있었다. 새 페이지는 맞는 묶음에 넣고, 하위 메뉴(들여쓰기)를 다시 만들지 않는다. 선택 표시는 `activeNavHref`가 가장 긴 경로 하나만 고른다. '섹터'(`/rankings/sectors`)는 메뉴에서 뺐다(페이지는 남아 있다).
- **하단 바의 키보드 높이는 이벤트만 믿지 않는다.** iOS 사파리는 검색창을 누르면 페이지를 스크롤하고 `visualViewport` resize를 중간 값으로 한 번만 보내거나 안 보낼 때가 있어, 바가 스크롤 때문에 숨거나 키보드 뒤에 남았다(2026-12-07 사용자: "키보드만 뜨고, 검색창은 위로 안올라오는 경우들이 있어"). 그래서 바 안에 포커스가 있으면 늘 보이고, 포커스가 들고 날 때 1초 동안 프레임마다 다시 잰다(`measureForAWhile`). 키보드가 올라와 있으면 바 아래를 카드 색으로 채운다: iOS 26 사파리가 키보드 위에 주소 알약과 입력 도우미를 반투명하게 띄워 그 사이로 페이지가 비쳤다(사용자: "검색창이 올라올때 이렇게 이상해지는 현상이 있어").
- 데스크톱 헤더는 스크롤해도 늘 보인다(2026-12-04까지는 아래로 스크롤하면 숨었고 그때마다 사이드바가 위아래로 움직였다). 스크롤로 숨는 것은 모바일 `BottomBar`뿐이다. 모바일 머리는 고정하지 않아 스크롤과 함께 올라간다.
- 모바일 머리는 두 줄이다(위: 브랜드와 장 상태, 아래: 가로로 미는 지수 띠). 한 줄에 브랜드와 지수 둘을 같이 두면 실기기(2026-12-04, 사용자 화면)에서 폭이 모자라 '코스피' 글자가 잘렸고 상태 표시줄에 바짝 붙어 보였다. 두 줄 사이에는 선을 긋지 않는다(사용자: "상단에 구분선 이상한데?").
- 모바일 머리의 맨 위는 20px에 `env(safe-area-inset-top)`을 더해 비워 둔다: iOS가 상태 표시줄 아래로 화면 위쪽을 흐리게 덮어, 머리를 바로 붙이면 브랜드가 희미하게 보인다(사용자: "상단이 너무 위에 딱 달라붙어서 ios 상단 처리 때문에 희미하게 보이는건 여전해"). 모바일에서 화면 위·아래 끝에 내용을 바짝 붙이지 않는다.
- 화면 위 끝에 닿는 `fixed` 요소에 반투명 검정 배경을 주지 않는다. 모바일 드로어의 어두운 배경은 덮개의 `bg-black/50`이 아니라 사이드바의 큰 그림자(`shadow-[0_0_0_100vmax_…]`)로 낸다. iOS 사파리가 위 끝의 고정 요소 색을 상태 표시줄 색으로 가져가 상태 표시줄이 회색 띠가 된 것으로 보았다(2026-12-04 사용자 화면의 띠 색이 흰 바탕 위 검정 50%와 같았다. 추정이고 실기기에서 원인을 확인하지는 못했다).
- `PageShell.tsx`, `SiteFooter.tsx`는 `'use client'`가 없고 서버 페이지가 import한다. 훅·이벤트 핸들러를 넣지 않는다.

## 파일

파일을 더하거나 지우면 이 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

| 파일 | 내용 |
| --- | --- |
| `AppHeader.tsx` | 상단 머리: 데스크톱은 브랜드·검색·지수 띠·계정(고정), 모바일은 두 줄(브랜드·장 상태 / 가로로 미는 지수 띠). `Brand` |
| `BottomBar.tsx` | 모바일 하단 바(검색, 메뉴). 키보드가 오르면 위로 이동(포커스 뒤 1초는 프레임마다 다시 잰다), 입력 중에는 늘 보임 |
| `LeftNav.tsx` | 사이드바: 묶음 메뉴(`navGroups`: 홈 / 시장 / 랭킹 / 커뮤니티), 관심 종목, 최근 본 종목(`useRecentStocks`, 지우기 버튼), 테마. 모바일은 드로어(브랜드·계정 포함) |
| `PageShell.tsx` | 페이지 본문 틀 `PageShell`(폭·여백)과 제목 줄 `PageHeader` |
| `query-provider.tsx` | `QueryClientProvider`와 DevTools. 시장 지수·시장지표·종목 요약·호가 쿼리가 쓴다 |
| `SiteFooter.tsx` | 본문 아래 안내 한 줄(시세 지연, 투자 참고용) |
