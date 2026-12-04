/**
 * DiscussionSection
 *
 * 종목별 토론방 (/stocks/[code] 하단)에 표시되는 글 작성 + 피드 + 좋아요/싫어요 + 댓글 토글.
 *
 * - 모양: 글쓰기 상자는 `Card` 한 장(왼쪽 내 아바타, 오른쪽 테두리 없는 textarea, 아래 줄에 글자 수·등록).
 *   글 목록은 `PostList`(카드 한 장 안의 행 목록)이고 행은 `PostCard`와 같은 꼴: 왼쪽 아바타, 오른쪽에
 *   작성자 줄(끝에 내 글 삭제) → 본문 → 조작 줄(좋아요·싫어요·댓글 버튼, 오른쪽 끝에 글 상세 링크).
 *   펼친 댓글은 행 아래 아바타 폭만큼 들여 쓴 옅은 면(`bg-muted/40`)에 `CommentSection`을 넣는다.
 * - 한 쪽에 PAGE_SIZE.ROOM개씩 읽고 목록 아래 쪽 번호로 옮겨 다닙니다(2026-12-04까지는 무한 스크롤이었다).
 *   탭 안이라 쪽 번호는 주소에 두지 않습니다.
 * - postgres_changes 채널로 INSERT/UPDATE/DELETE를 실시간 반영해 새로고침 없이 동기화됩니다.
 *   새 글은 1쪽을 보고 있을 때만 목록 앞에 붙이고, 다른 쪽에서는 '새 글 n개' 알림으로 1쪽에 가게 합니다.
 * - 좋아요/싫어요는 optimistic update + 본인 글 비활성화 + 상호배타 토글 규칙을 따릅니다.
 *   (실제 카운트는 DB 트리거가 posts 테이블에 갱신하므로 클라이언트는 row만 add/remove.)
 */

'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { ThumbsUp, ThumbsDown, Trash2, MessageSquare, ChevronRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { firstOrNull } from '@/lib/supabase/normalize';
import { addReaction, removeReaction } from '@/lib/post-reactions';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import CommentSection from './CommentSection';
import { AuthorLine, Avatar } from './parts';
import { PAGE_SIZE } from '@/lib/constants';
import { totalPagesOf } from '@/lib/pagination';
import { Pagination } from '@/components/ui/pagination';
import { Card, EmptyState } from '@/components/ui/card';
import { PostList, PostListSkeleton } from './PostCard';

type PostWithAuthor = {
  id: string;
  content: string;
  created_at: string;
  like_count: number;
  dislike_count: number;
  comment_count: number;
  user_id: string;
  profiles: {
    nickname: string;
    score: number;
    is_premium: boolean;
  }[] | null;
};

interface Props {
  roomId: string;
  stockCode: string;
}

const POST_SELECT =
  'id, content, created_at, like_count, dislike_count, comment_count, user_id, profiles!posts_user_id_fkey(nickname, score, is_premium)';

/** 조작 줄의 작은 버튼(좋아요·싫어요·댓글) 공통 모양 */
const ACTION_BUTTON = 'flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors';
/** 누르지 않은 상태 */
const ACTION_IDLE = 'border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground disabled:cursor-default';
/** 본인 글이라 누를 수 없는 상태 */
const ACTION_DISABLED = 'cursor-not-allowed border-border bg-card text-muted-foreground/40';

export default function DiscussionSection({ roomId, stockCode }: Props) {
  const { user, nickname, signInWithGoogle } = useAuth();
  const [posts, setPosts] = useState<PostWithAuthor[]>([]);
  const [loading, setLoading] = useState(true);
  // 쪽 번호는 방(roomId)마다 따로다. 다른 종목으로 넘어가면 1쪽부터
  const [pageState, setPageState] = useState({ roomId, page: 1 });
  const page = pageState.roomId === roomId ? pageState.page : 1;
  // 이 방의 전체 글 수(쪽 번호 줄에 쓴다)와, 다른 쪽을 보는 동안 올라온 새 글 수
  const [total, setTotal] = useState(0);
  const [newCount, setNewCount] = useState(0);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [likedSet, setLikedSet] = useState<Set<string>>(new Set());
  const [dislikedSet, setDislikedSet] = useState<Set<string>>(new Set());
  const [openComments, setOpenComments] = useState<Set<string>>(new Set());
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const listTopRef = useRef<HTMLDivElement>(null);
  // 실시간 콜백(구독은 방마다 한 번 건다)에서 지금 쪽과 목록을 읽기 위한 ref
  const pageRef = useRef(page);
  const postsRef = useRef(posts);
  useEffect(() => {
    pageRef.current = page;
    postsRef.current = posts;
  });

  const toggleComments = useCallback((postId: string) => {
    setOpenComments((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      return next;
    });
  }, []);

  // 게시글 목록 조회 (지금 쪽). 전체 글 수도 같이 읽는다
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const supabase = createClient();
    const from = (page - 1) * PAGE_SIZE.ROOM;
    supabase
      .from('posts')
      .select(POST_SELECT, { count: 'exact' })
      .eq('room_id', roomId)
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE.ROOM - 1)
      .then(({ data, count }) => {
        if (cancelled) return;
        const list = (data as PostWithAuthor[]) ?? [];
        setPosts(list);
        setTotal(count ?? list.length);
        if (page === 1) setNewCount(0);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [roomId, page]);

  // 쪽을 옮기면 목록 맨 위가 보이게 올린다(1쪽의 새 글 알림에서도 쓴다)
  const goToPage = useCallback(
    (next: number) => {
      setPageState({ roomId, page: next });
      setOpenComments(new Set());
      listTopRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    },
    [roomId],
  );

  // 현재 유저의 좋아요 / 싫어요 목록
  useEffect(() => {
    if (!user) {
      setLikedSet(new Set());
      setDislikedSet(new Set());
      return;
    }
    const supabase = createClient();
    supabase
      .from('post_likes')
      .select('post_id')
      .eq('user_id', user.id)
      .then(({ data }) => {
        setLikedSet(new Set(data?.map((r) => r.post_id) ?? []));
      });
    supabase
      .from('post_dislikes')
      .select('post_id')
      .eq('user_id', user.id)
      .then(({ data }) => {
        setDislikedSet(new Set(data?.map((r) => r.post_id) ?? []));
      });
  }, [user]);

  // 실시간 구독
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'posts', filter: `room_id=eq.${roomId}` },
        async (payload) => {
          const { data } = await supabase
            .from('posts')
            .select(POST_SELECT)
            .eq('id', payload.new.id)
            .single();
          if (!data) return;
          setTotal((t) => t + 1);
          if (pageRef.current === 1) {
            // 1쪽을 보고 있으면 맨 앞에 붙이고 쪽 크기를 넘는 끝은 다음 쪽으로 밀려난다
            setPosts((prev) => [data as PostWithAuthor, ...prev].slice(0, PAGE_SIZE.ROOM));
          } else {
            setNewCount((n) => n + 1);
          }
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'posts', filter: `room_id=eq.${roomId}` },
        (payload) => {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === payload.new.id
                ? {
                    ...p,
                    like_count: payload.new.like_count,
                    dislike_count: payload.new.dislike_count,
                    comment_count: payload.new.comment_count,
                  }
                : p,
            ),
          );
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'posts' },
        (payload) => {
          // DELETE는 방으로 거르지 못한다. 지금 목록에 있던 글일 때만 전체 수를 줄인다
          // (내가 지운 글은 handleDelete가 이미 목록과 수를 고쳐 여기서는 건너뛴다)
          if (!postsRef.current.some((p) => p.id === payload.old.id)) return;
          setTotal((t) => Math.max(0, t - 1));
          setPosts((prev) => prev.filter((p) => p.id !== payload.old.id));
        },
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [roomId]);

  const handleSubmit = useCallback(async () => {
    if (!user) {
      signInWithGoogle();
      return;
    }
    if (!content.trim() || submitting) return;
    setSubmitting(true);
    const supabase = createClient();
    await supabase.from('posts').insert({
      room_id: roomId,
      stock_code: stockCode,
      user_id: user.id,
      content: content.trim(),
    });
    setContent('');
    setSubmitting(false);
    textareaRef.current?.focus();
  }, [user, content, submitting, roomId, stockCode, signInWithGoogle]);

  const handleLike = useCallback(async (postId: string) => {
    if (!user) {
      signInWithGoogle();
      return;
    }
    const isLiked = likedSet.has(postId);
    const isDisliked = dislikedSet.has(postId);
    const supabase = createClient();

    if (isLiked) {
      // 좋아요 취소
      setLikedSet((prev) => { const n = new Set(prev); n.delete(postId); return n; });
      setPosts((prev) => prev.map((p) => p.id === postId ? { ...p, like_count: p.like_count - 1 } : p));
      await removeReaction(supabase, postId, user.id, 'like');
    } else {
      // 좋아요 추가 (싫어요 있으면 동시에 제거)
      setLikedSet((prev) => { const n = new Set(prev); n.add(postId); return n; });
      setPosts((prev) => prev.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          like_count: p.like_count + 1,
          dislike_count: isDisliked ? p.dislike_count - 1 : p.dislike_count,
        };
      }));
      if (isDisliked) {
        setDislikedSet((prev) => { const n = new Set(prev); n.delete(postId); return n; });
        await removeReaction(supabase, postId, user.id, 'dislike');
      }
      await addReaction(supabase, postId, user.id, 'like');
    }
  }, [user, likedSet, dislikedSet, signInWithGoogle]);

  const handleDislike = useCallback(async (postId: string) => {
    if (!user) {
      signInWithGoogle();
      return;
    }
    const isDisliked = dislikedSet.has(postId);
    const isLiked = likedSet.has(postId);
    const supabase = createClient();

    if (isDisliked) {
      // 싫어요 취소
      setDislikedSet((prev) => { const n = new Set(prev); n.delete(postId); return n; });
      setPosts((prev) => prev.map((p) => p.id === postId ? { ...p, dislike_count: p.dislike_count - 1 } : p));
      await removeReaction(supabase, postId, user.id, 'dislike');
    } else {
      // 싫어요 추가 (좋아요 있으면 동시에 제거)
      setDislikedSet((prev) => { const n = new Set(prev); n.add(postId); return n; });
      setPosts((prev) => prev.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          dislike_count: p.dislike_count + 1,
          like_count: isLiked ? p.like_count - 1 : p.like_count,
        };
      }));
      if (isLiked) {
        setLikedSet((prev) => { const n = new Set(prev); n.delete(postId); return n; });
        await removeReaction(supabase, postId, user.id, 'like');
      }
      await addReaction(supabase, postId, user.id, 'dislike');
    }
  }, [user, likedSet, dislikedSet, signInWithGoogle]);

  const handleDelete = useCallback(async (postId: string) => {
    if (!user) return;
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setTotal((t) => Math.max(0, t - 1));
    const supabase = createClient();
    await supabase.from('posts').delete().eq('id', postId).eq('user_id', user.id);
  }, [user]);

  return (
    <div>
      {/* 글 작성 폼: 왼쪽 내 아바타, 오른쪽 테두리 없는 textarea, 아래 줄에 글자 수·안내와 등록 버튼 */}
      <Card className="mb-4 p-4">
        <div className="flex gap-3">
          <Avatar nickname={user ? nickname : null} />
          <div className="min-w-0 flex-1">
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onFocus={() => { if (!user) signInWithGoogle(); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSubmit();
              }}
              placeholder={user ? '이 종목에 대한 의견을 남겨보세요' : '로그인 후 의견을 남길 수 있습니다. 클릭하여 로그인'}
              className="field-sizing-content block max-h-60 min-h-14 w-full resize-none bg-transparent py-1.5 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
              rows={3}
              maxLength={1000}
              readOnly={!user}
            />
            <div className="mt-2 flex items-center gap-3 border-t border-border/70 pt-3">
              <span className="text-xs tabular-nums text-muted-foreground">{content.length} / 1000</span>
              {user && (
                <span className="hidden text-xs text-muted-foreground/80 sm:inline">Ctrl+Enter로 등록</span>
              )}
              <button
                onClick={handleSubmit}
                disabled={user ? (!content.trim() || submitting) : false}
                className="ml-auto h-9 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {user ? (submitting ? '등록 중...' : '등록') : '로그인'}
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* 목록 머리: 전체 글 수, 다른 쪽을 보는 동안 올라온 새 글 알림. 쪽을 옮기면 여기로 올라온다 */}
      <div ref={listTopRef} className="mb-2 flex min-h-6 scroll-mt-20 items-center justify-between gap-2 px-1">
        <p className="text-xs text-muted-foreground">
          글 <span className="tabular-nums">{total.toLocaleString()}</span>개
        </p>
        {newCount > 0 && page !== 1 && (
          <button
            type="button"
            onClick={() => goToPage(1)}
            className="rounded-md bg-primary/10 px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
          >
            새 글 {newCount}개 보기
          </button>
        )}
      </div>

      {/* 게시글 목록: 카드 한 장 안의 행 목록 */}
      {loading ? (
        <PostListSkeleton rows={3} />
      ) : posts.length === 0 ? (
        <Card>
          <EmptyState>아직 게시글이 없습니다. 첫 의견을 남겨보세요!</EmptyState>
        </Card>
      ) : (
        <>
          <PostList>
            {posts.map((post) => {
              const profile = firstOrNull(post.profiles);
              const isMyPost = user?.id === post.user_id;
              const commentsOpen = openComments.has(post.id);
              return (
                <div key={post.id}>
                  <div className="flex gap-3 px-4 py-3.5">
                    <Avatar nickname={profile?.nickname} />
                    <div className="min-w-0 flex-1">
                      <AuthorLine nickname={profile?.nickname} isPremium={profile?.is_premium} createdAt={post.created_at}>
                        {isMyPost && (
                          <button
                            onClick={() => handleDelete(post.id)}
                            className="-my-1 flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                            aria-label="삭제"
                            title="삭제"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </AuthorLine>

                      <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                        {post.content}
                      </p>

                      {/* 조작 줄: 좋아요·싫어요·댓글, 오른쪽 끝에 글 상세 */}
                      <div className="mt-2.5 flex items-center gap-1.5">
                        {/* 좋아요 - 본인 글은 비활성화 */}
                        <button
                          onClick={() => handleLike(post.id)}
                          disabled={isMyPost}
                          aria-pressed={likedSet.has(post.id)}
                          title={isMyPost ? '본인 글에는 좋아요를 누를 수 없습니다' : undefined}
                          className={cn(
                            ACTION_BUTTON,
                            likedSet.has(post.id)
                              ? 'border-primary/30 bg-primary/10 text-primary'
                              : isMyPost
                                ? ACTION_DISABLED
                                : ACTION_IDLE,
                          )}
                        >
                          <ThumbsUp className="size-3.5" aria-hidden />
                          <span className="sr-only">좋아요</span>
                          <span className="tabular-nums">{post.like_count}</span>
                        </button>

                        {/* 싫어요 - 본인 글은 비활성화 */}
                        <button
                          onClick={() => handleDislike(post.id)}
                          disabled={isMyPost}
                          aria-pressed={dislikedSet.has(post.id)}
                          title={isMyPost ? '본인 글에는 싫어요를 누를 수 없습니다' : undefined}
                          className={cn(
                            ACTION_BUTTON,
                            dislikedSet.has(post.id)
                              ? 'border-foreground/25 bg-accent text-foreground'
                              : isMyPost
                                ? ACTION_DISABLED
                                : ACTION_IDLE,
                          )}
                        >
                          <ThumbsDown className="size-3.5" aria-hidden />
                          <span className="sr-only">싫어요</span>
                          <span className="tabular-nums">{post.dislike_count}</span>
                        </button>

                        {/* 댓글 펼치기 */}
                        <button
                          onClick={() => toggleComments(post.id)}
                          aria-expanded={commentsOpen}
                          className={cn(
                            ACTION_BUTTON,
                            commentsOpen ? 'border-primary/30 bg-primary/10 text-primary' : ACTION_IDLE,
                          )}
                        >
                          <MessageSquare className="size-3.5" aria-hidden />
                          <span className="sr-only">댓글</span>
                          <span className="tabular-nums">{post.comment_count}</span>
                        </button>

                        <Link
                          href={`/discussions/${post.id}`}
                          className="ml-auto flex h-8 shrink-0 items-center gap-0.5 rounded-lg pl-2 pr-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                        >
                          자세히
                          <ChevronRight className="size-3.5" aria-hidden />
                        </Link>
                      </div>
                    </div>
                  </div>

                  {commentsOpen && (
                    <div className="border-t border-border/70 bg-muted/40 py-3.5 pl-15 pr-4">
                      <CommentSection postId={post.id} />
                    </div>
                  )}
                </div>
              );
            })}
          </PostList>

          <Pagination
            page={page}
            totalPages={totalPagesOf(total, PAGE_SIZE.ROOM)}
            onPageChange={goToPage}
            className="mt-4"
          />
        </>
      )}
    </div>
  );
}
