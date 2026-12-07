# `src/contexts/` 전역 상태

위: [src 입구](../CLAUDE.md) → [저장소 규칙](../../CLAUDE.md). 위 문서의 규칙은 여기서 되풀이하지 않는다.

## 이 폴더

앱 전체가 나눠 쓰는 상태의 Provider와 그것을 읽는 훅이다(로그인, 즐겨찾기, 모바일 사이드바). Provider는 `app/layout.tsx`가 한 번 놓는다(순서는 [app 안내](../app/CLAUDE.md)). 테마는 여기가 아니라 `components/theme-provider.tsx`에 있다.

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 로그인 상태·닉네임을 읽는다 | `AuthContext.tsx`의 `useAuth` | 닉네임은 profiles 테이블에서 읽는다 |
| 로그인·로그아웃을 건다, 복귀 경로를 정한다 | `AuthContext.tsx`의 `AuthProvider`(안의 `signInWithGoogle`, `signOut`) | 복귀 경로는 `STORAGE_KEYS.POST_AUTH_NEXT`(sessionStorage). 복귀 처리는 [app 안내](../app/CLAUDE.md)의 인증 흐름 |
| 즐겨찾기 목록·추가·삭제·순서 | `FavoritesContext.tsx`의 `useFavorites`, `FavoritesProvider`, `reorderFavorites` | favorites 테이블(`sort_order`, RPC `reorder_favorites`), localStorage(`STORAGE_KEYS.FAVORITES`, 배열 순서) |
| 로그인 때 로컬 즐겨찾기를 서버로 합친다 | `FavoritesContext.tsx`의 `FavoritesProvider`, `loadLocal`, `clearLocal` | '지킬 것' |
| 모바일 사이드바 열고 닫기 | `SidebarContext.tsx`의 `useSidebar`, `SidebarProvider` | 쓰는 곳 `LeftNav`, `BottomBar` |

## 지킬 것

- 새 전역 상태는 Context를 하나 더 만들기 전에 기존 Context(`Auth`·`Favorites`·`Sidebar`)나 `ThemeProvider`에 들어갈 수 있는지 먼저 본다. Provider가 늘면 `app/layout.tsx`의 중첩 순서도 늘어난다.
- `useAuth`와 `useFavorites`는 Provider 밖에서 부르면 던진다. `useSidebar`는 기본값이 있어 던지지 않고 조용히 아무 일도 안 한다. 새 훅은 앞의 쪽을 따른다.
- 즐겨찾기는 이중 저장소다. 비로그인은 localStorage(`STORAGE_KEYS.FAVORITES`), 로그인 중에는 모든 추가·삭제를 favorites 테이블에 쓴다. 로그인으로 바뀌는 순간 localStorage의 목록을 `upsert`(`user_id,stock_code`, `ignoreDuplicates`)로 서버에 합치고 비운다.
- 즐겨찾기 순서: 배열 순서가 화면 순서다. 서버는 `sort_order asc nulls last, created_at asc`로 읽는다. 새로 더한 행(insert, 로그인 병합)은 `sort_order`가 null이라 맨 뒤에 붙고, 드래그하면 `reorder_favorites(codes)`가 목록 전체를 0부터 다시 매긴다. 사용자가 고칠 수 있는 열은 `sort_order`뿐이다(`supabase/migrations/20261207000001_favorites_sort_order.sql`).
- 로컬 목록은 서버 `upsert`가 성공(`error` 없음)했을 때만 비운다. 실패하면 남겨 두고 다음 로그인 때 다시 시도한다. 이 순서를 바꾸면 비로그인 때 쌓은 즐겨찾기가 사라진다.
- `addFavorite`·`removeFavorite`는 `setFavorites` 업데이터 안에서 Supabase 쓰기와 `saveLocal`을 부르고 쓰기 오류는 버린다(업데이터는 순수해야 한다). 고칠 때 이 점을 먼저 본다.
- 스토리지 키의 리터럴은 바꾸지 않는다([src 입구](../CLAUDE.md)의 '지킬 것').

## 파일

파일을 더하거나 지우면 이 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

| 파일 | 내용 |
| --- | --- |
| `AuthContext.tsx` | Supabase 세션 전역 상태(`AuthProvider`, `useAuth`). `user`·`nickname`(profiles에서 읽음)·`loading`, Google OAuth 로그인(`signInWithGoogle`)과 `signOut`. 복귀 경로는 `STORAGE_KEYS.POST_AUTH_NEXT`(sessionStorage)에 저장 |
| `FavoritesContext.tsx` | 즐겨찾기 전역 상태(`FavoritesProvider`, `useFavorites`, `FavoriteStock`). 로그인은 favorites 테이블, 비로그인은 localStorage. 로그인 때 로컬 목록을 서버로 합침. 드래그 정렬(`reorderFavorites`) |
| `SidebarContext.tsx` | 모바일 사이드바 열림 상태(`SidebarProvider`, `useSidebar`: `isOpen`·`open`·`close`·`toggle`). Provider 밖에서도 기본값으로 동작 |
