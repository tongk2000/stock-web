# `src/components/discussion/` 토론

위: [components 안내](../CLAUDE.md) → [src 입구](../../CLAUDE.md) → [저장소 규칙](../../../CLAUDE.md). 디자인 규약과 여러 폴더에 걸친 규칙은 components 안내에 있다. 여기서 되풀이하지 않는다.

## 이 폴더

토론 게시판(`/discussions`), 종목 토론방(종목 상세의 탭), 글 상세(`/discussions/[id]`), 홈 토론 구역의 화면 부품이다. 글·댓글·반응은 브라우저에서 Supabase(`lib/supabase/client.ts`)로 바로 읽고 쓰며, 세 곳이 Realtime을 구독한다.

| 화면 | 들머리 | 부르는 곳 |
| --- | --- | --- |
| 토론 게시판 | `DiscussionBoard` → `PostComposer`, `DiscussionFeed` → `PostCard` | `app/discussions/page.tsx` |
| 검색 결과의 토론 글 | `PostList` → `PostCard` | `app/search/page.tsx` |
| 종목 토론방 | `DiscussionSection` → `CommentSection` | `stock/StockDetailTabs.tsx` |
| 글 상세 | `PostStockContext`, `parts.tsx`의 부품, `PostLikeButtons`, `CommentSection` | `app/discussions/[id]/page.tsx` |
| 홈 토론 구역 | `HomeDiscussion` → `DiscussionFeed` | `app/page.tsx` |

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 토론방(작성, 쪽 번호, 실시간) | `DiscussionSection.tsx` `POST_SELECT`, `goToPage`, `pageState`, `newCount`, `handleSubmit`, `handleDelete` | `PAGE_SIZE.ROOM`, 채널 `room:<roomId>` |
| 글 좋아요·싫어요 | `DiscussionSection.tsx` `handleLike`, `handleDislike`, `PostLikeButtons.tsx` `PostLikeButtons` | `lib/post-reactions.ts`, 채널 `post-detail:<postId>` |
| 댓글·답글(1단계, 멘션) | `CommentSection.tsx` `SELECT_COLS`, `normalize`, `handleSubmit`, `startReply`, `CommentItem` | 채널 `comments:<postId>` |
| 토론 피드(검색어·정렬·종목 거르기) | `DiscussionFeed.tsx` `requestKey`, `Loaded`, `FeedSort`, `PostCard.tsx` `PostCard`, `PostList`, `PostListSkeleton`, `POST_CARD_SELECT` | `PAGE_SIZE.DEFAULT`. 쪽 번호(`page`·`hrefForPage`)와 전체 건수(`count: 'exact'`) |
| 토론 게시판(글쓰기 입구, 정렬·범위 전환, 옆 단) | `DiscussionBoard.tsx` `SORTS`, `SCOPES`, `Segmented`, `HotStock` | `app/discussions/page.tsx`가 `hotStocks`를 넘긴다 |
| 게시판 글쓰기(종목 고르기 → 등록) | `PostComposer.tsx` `handleSubmit`, `pick`, `QUICK_PICKS`, `MAX_LENGTH` | `discussion_rooms`(공식방), `posts`. `hooks/useStockSuggestions.ts` |
| 토론 공용 부품(아바타, 작성자 줄, 종목 칩, 반응 수) | `parts.tsx` `Avatar`, `AuthorLine`, `ProBadge`, `StockChip`, `PostStats`, `AVATAR_TONES` | `lib/discussion.ts` `avatarInitial`, `hashIndex` |
| 글 상세의 종목 맥락 카드 | `PostStockContext.tsx` `PostStockContext` | `hooks/useStockSummary.ts` |
| 홈 토론 구역(관심 종목·전체 전환) | `HomeDiscussion.tsx` `PREVIEW_COUNT`, `TABS` | `DiscussionFeed`의 `limit` |
| 토론 검색 폼 | `DiscussionSearchForm.tsx` | Enter는 `/discussions?q=` |

## 지킬 것

- 토론방 실시간(`DiscussionSection`): 채널 `room:<roomId>`가 `posts`의 INSERT·UPDATE·DELETE를 듣고 로컬 `posts`에 증분 반영한다(리페치 없음). INSERT는 새 id로 `POST_SELECT`를 한 번 조회해 (1쪽이면) 앞에 붙이고, UPDATE는 세 카운트만, DELETE는 id로 거른다(필터 없이 구독). 내 글도 INSERT 이벤트로 받으니 Realtime이 끊기면 안 보인다. 댓글은 `insert().select()`로 바로 넣고 id로 중복을 막는다.
- 토론방의 실시간 INSERT는 1쪽을 볼 때만 목록 앞에 붙이고(쪽 크기를 넘는 끝은 잘라 낸다), 다른 쪽에서는 `newCount`만 올려 '새 글 n개 보기'로 알린다. 실시간 콜백은 `pageRef`·`postsRef`로 지금 쪽과 목록을 읽는다(구독은 방마다 한 번).
- 구독은 `useEffect` cleanup에서 `supabase.removeChannel(channel)`로 푼다(`DiscussionSection`, `CommentSection`, `PostLikeButtons` 세 곳 모두). 새 구독도 같이 한다. 빠지면 채널이 쌓인다.
- 좋아요·싫어요 규칙(배타, 본인 글 막기)이 `DiscussionSection`과 `PostLikeButtons`에 따로 있어 한쪽을 고치면 다른 쪽도 본다. 좋아요·싫어요, 글·댓글 삭제는 화면을 먼저 바꾸고 응답 `error`를 보지 않는다(되돌리기가 없다. 새 낙관적 업데이트는 실패하면 되돌린다).
- **토론 화면은 `parts.tsx`의 부품으로 맞춘다**(아바타 + 작성자 줄 → 본문 → 반응). 글 목록·토론방·댓글·글 상세가 같은 모양이어야 한다. 프로필 사진이 없어 아바타는 닉네임 첫 글자와 해시로 고른 색이다(같은 닉네임은 늘 같은 색). `AVATAR_TONES`만 `sky-*`·`rose-*` 같은 색을 직접 쓴다(강조색 규약의 예외).
- 주소가 있는 목록(게시판)은 쪽 번호를 쿼리(`?page=`)에 두고 링크로, 탭 안의 목록(종목 토론방)은 상태로 두고 버튼으로 옮긴다. 무한 스크롤을 다시 만들지 않는다(components 안내).
- `PostCard.tsx`, `DiscussionSearchForm.tsx`, `parts.tsx`는 `'use client'`가 없고 서버 페이지가 import한다. 훅·이벤트 핸들러를 넣지 않는다.

## 파일

파일을 더하거나 지우면 이 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

| 파일 | 내용 |
| --- | --- |
| `CommentSection.tsx` | 글 하나의 댓글·답글(아바타 행, 답글은 세로선 안), 입력 줄, 실시간 INSERT·DELETE |
| `DiscussionBoard.tsx` | 토론 게시판 본문: 글쓰기 입구, 최신·인기와 전체·관심 종목 전환, 검색, 피드, 옆 단(글이 많은 종목, 관심 종목 토론방, 이용 안내) |
| `DiscussionFeed.tsx` | 토론 글 피드(검색어·정렬·종목 거르기·개수 제한, 쪽 번호). 게시판·홈이 같이 쓴다 |
| `DiscussionSearchForm.tsx` | `/discussions?q=` 검색 폼 |
| `DiscussionSection.tsx` | 종목 토론방: 글쓰기 상자, 글 행(아바타·조작 줄·'자세히' 링크), 좋아요·싫어요, 댓글 펼치기, 쪽 번호, 실시간 |
| `HomeDiscussion.tsx` | 홈 토론 구역: 관심 종목 글과 전체 최근 글 전환(둘 다 미리보기) |
| `parts.tsx` | 토론 공용 부품: `Avatar`(닉네임 첫 글자·색), `AuthorLine`, `ProBadge`, `StockChip`, `PostStats` |
| `PostCard.tsx` | 토론글 목록의 한 행(`PostCard`), 목록 카드(`PostList`, `PostListSkeleton`), 피드 select `POST_CARD_SELECT` |
| `PostComposer.tsx` | 게시판 글쓰기: 종목 고르기(검색, 관심·최근 본 종목) → 내용 → 그 종목 공식 토론방에 등록 |
| `PostLikeButtons.tsx` | 글 상세 본문 카드 아래 줄의 좋아요·싫어요·댓글 수, 실시간 카운트 |
| `PostStockContext.tsx` | 글 상세 맨 위 종목 맥락 카드(종목명·코드·시장, `useStockSummary`의 현재가·등락, 종목 토론방으로) |
