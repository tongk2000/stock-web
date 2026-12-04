/**
 * CommentSection
 *
 * 게시글 하나에 대한 댓글/답글 트리. 토론방 피드와 게시글 상세 페이지에서 모두 사용합니다.
 *
 * 구조:
 *   - 데이터는 평탄화되어 있습니다 — 답글의 `parent_id`는 항상 최상위 댓글의 id를 가리킵니다.
 *     (대댓글의 대댓글도 같은 부모로 묶음 → 깊이 1단계만 렌더링)
 *   - 답글 작성 시 `reply_to_user_id`로 멘션 대상을 기록해 "@nickname" 표시에 사용합니다.
 *
 * 실시간:
 *   - INSERT: 본인이 등록한 row는 insert().select()로 즉시 받아 미리 추가, 실시간 핸들러는 id로 dedup.
 *   - DELETE: payload.old.id 만 오므로 그 id를 prev에서 걸러냅니다.
 *
 * 모양: 댓글 행은 왼쪽 작은 아바타 + 작성자 줄(`AuthorLine`) → 본문 → '답글'·'삭제' 글자 버튼 줄.
 *   답글은 그 댓글의 본문 칸 안에서 왼쪽 세로선으로 들여 쓰고 아바타·본문을 한 단계 작게 그린다.
 *   맨 아래 입력 줄은 내 아바타 + 입력 + 등록 버튼(답글 중이면 입력 위에 "@닉네임님에게 답글 · 취소").
 *   바깥 면(카드, 행 안의 옅은 면)은 쓰는 쪽이 정한다(이 컴포넌트는 면을 그리지 않는다).
 *
 * 조인 정규화:
 *   - profiles 외래키는 Supabase가 객체 1개 또는 1요소 배열로 줄 수 있어 `firstOrNull`로 통일.
 */

'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { firstOrNull } from '@/lib/supabase/normalize';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { UNKNOWN_AUTHOR } from '@/lib/discussion';
import { AuthorLine, Avatar } from './parts';

type CommentRow = {
  id: string;
  post_id: string;
  parent_id: string | null;
  user_id: string;
  reply_to_user_id: string | null;
  content: string;
  created_at: string;
  profiles: { nickname: string; is_premium: boolean }[] | { nickname: string; is_premium: boolean } | null;
  reply_to: { nickname: string }[] | { nickname: string } | null;
};

type Comment = {
  id: string;
  post_id: string;
  parent_id: string | null;
  user_id: string;
  reply_to_user_id: string | null;
  reply_to_nickname: string | null;
  content: string;
  created_at: string;
  nickname: string;
  is_premium: boolean;
};

interface Props {
  postId: string;
}

const SELECT_COLS =
  'id, post_id, parent_id, user_id, reply_to_user_id, content, created_at, ' +
  'profiles!comments_user_id_fkey(nickname, is_premium), ' +
  'reply_to:profiles!comments_reply_to_user_id_fkey(nickname)';

function normalize(row: CommentRow): Comment {
  const p = firstOrNull(row.profiles);
  const r = firstOrNull(row.reply_to);
  return {
    id: row.id,
    post_id: row.post_id,
    parent_id: row.parent_id,
    user_id: row.user_id,
    reply_to_user_id: row.reply_to_user_id,
    reply_to_nickname: r?.nickname ?? null,
    content: row.content,
    created_at: row.created_at,
    nickname: p?.nickname ?? UNKNOWN_AUTHOR,
    is_premium: p?.is_premium ?? false,
  };
}

export default function CommentSection({ postId }: Props) {
  const { user, nickname: myNickname, signInWithGoogle } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyTarget, setReplyTarget] = useState<Comment | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setLoading(true);
    const supabase = createClient();
    supabase
      .from('comments')
      .select(SELECT_COLS)
      .eq('post_id', postId)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        setComments(((data as unknown as CommentRow[]) ?? []).map(normalize));
        setLoading(false);
      });
  }, [postId]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`comments:${postId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'comments', filter: `post_id=eq.${postId}` },
        async (payload) => {
          const { data } = await supabase
            .from('comments')
            .select(SELECT_COLS)
            .eq('id', payload.new.id)
            .single();
          if (!data) return;
          const next = normalize(data as unknown as CommentRow);
          setComments((prev) => (prev.some((c) => c.id === next.id) ? prev : [...prev, next]));
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'comments' },
        (payload) => {
          setComments((prev) => prev.filter((c) => c.id !== payload.old.id));
        },
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [postId]);

  const handleSubmit = useCallback(async () => {
    if (!user) {
      signInWithGoogle();
      return;
    }
    if (!content.trim() || submitting) return;
    setSubmitting(true);

    // 대댓글은 모두 최상위 댓글의 자식으로 평탄화
    const parentId = replyTarget
      ? (replyTarget.parent_id ?? replyTarget.id)
      : null;
    const replyToUserId = replyTarget && replyTarget.parent_id
      ? replyTarget.user_id
      : null;

    const supabase = createClient();
    // 삽입된 행을 조인과 함께 되돌려받아 즉시 목록에 반영 (realtime INSERT 핸들러는 id로 dedup).
    const { data: inserted } = await supabase
      .from('comments')
      .insert({
        post_id: postId,
        parent_id: parentId,
        user_id: user.id,
        reply_to_user_id: replyToUserId,
        content: content.trim(),
      })
      .select(SELECT_COLS)
      .single();

    if (inserted) {
      const next = normalize(inserted as unknown as CommentRow);
      setComments((prev) => (prev.some((c) => c.id === next.id) ? prev : [...prev, next]));
    }

    setContent('');
    setReplyTarget(null);
    setSubmitting(false);
  }, [user, content, submitting, postId, replyTarget, signInWithGoogle]);

  const handleDelete = useCallback(async (commentId: string) => {
    if (!user) return;
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    const supabase = createClient();
    await supabase.from('comments').delete().eq('id', commentId).eq('user_id', user.id);
  }, [user]);

  const startReply = useCallback((target: Comment) => {
    if (!user) {
      signInWithGoogle();
      return;
    }
    setReplyTarget(target);
    setTimeout(() => textareaRef.current?.focus(), 0);
  }, [user, signInWithGoogle]);

  const topLevel = comments.filter((c) => c.parent_id === null);
  const repliesByParent = new Map<string, Comment[]>();
  for (const c of comments) {
    if (c.parent_id) {
      const list = repliesByParent.get(c.parent_id) ?? [];
      list.push(c);
      repliesByParent.set(c.parent_id, list);
    }
  }

  return (
    <div>
      {loading ? (
        <div className="space-y-4" aria-label="댓글을 불러오는 중">
          {[0, 1].map((i) => (
            <div key={i} className="flex gap-2.5">
              <div className="size-6 shrink-0 animate-pulse rounded-full bg-muted" />
              <div className="min-w-0 flex-1 space-y-1.5 py-0.5">
                <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : topLevel.length === 0 ? (
        <p className="py-1 text-sm text-muted-foreground">첫 댓글을 남겨보세요.</p>
      ) : (
        <ul className="space-y-4">
          {topLevel.map((c) => {
            const replies = repliesByParent.get(c.id) ?? [];
            return (
              <li key={c.id}>
                <CommentItem
                  comment={c}
                  canDelete={user?.id === c.user_id}
                  canReply={true}
                  onReply={() => startReply(c)}
                  onDelete={() => handleDelete(c.id)}
                >
                  {replies.length > 0 && (
                    <ul className="mt-3 space-y-3 border-l-2 border-border/70 pl-3">
                      {replies.map((r) => (
                        <li key={r.id}>
                          <CommentItem
                            comment={r}
                            isReply
                            canDelete={user?.id === r.user_id}
                            canReply={true}
                            onReply={() => startReply(r)}
                            onDelete={() => handleDelete(r.id)}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </CommentItem>
              </li>
            );
          })}
        </ul>
      )}

      {/* 입력 줄: 내 아바타 + 입력 + 등록 */}
      <div className={cn('flex items-start gap-2.5', topLevel.length > 0 && 'mt-4 border-t border-border/70 pt-4')}>
        <Avatar nickname={user ? myNickname : null} size="sm" className="mt-1.5" />
        <div className="min-w-0 flex-1">
          {user && replyTarget && (
            <div className="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="min-w-0 truncate">
                <span className="font-medium text-primary">@{replyTarget.nickname}</span>
                님에게 답글
              </span>
              <span aria-hidden>·</span>
              <button
                onClick={() => setReplyTarget(null)}
                className="shrink-0 font-medium transition-colors hover:text-foreground"
              >
                취소
              </button>
            </div>
          )}
          <div className="flex items-end gap-2">
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onFocus={() => { if (!user) signInWithGoogle(); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSubmit();
              }}
              placeholder={
                !user
                  ? '로그인 후 댓글을 작성할 수 있습니다. 클릭하여 로그인'
                  : replyTarget ? '답글을 입력하세요' : '댓글을 입력하세요'
              }
              className="field-sizing-content max-h-40 min-h-9 min-w-0 flex-1 resize-none rounded-lg border border-input bg-background px-3 py-1.5 text-sm leading-5 text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/25"
              rows={2}
              maxLength={500}
              readOnly={!user}
            />
            <button
              onClick={handleSubmit}
              disabled={user ? (!content.trim() || submitting) : false}
              className="h-9 shrink-0 rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {user ? (submitting ? '등록 중' : '등록') : '로그인'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 댓글 한 줄: 아바타 + 작성자 줄 → 본문(멘션) → '답글'·'삭제'. `children`은 본문 칸 아래(답글 목록) */
function CommentItem({
  comment,
  isReply = false,
  canDelete,
  canReply,
  onReply,
  onDelete,
  children,
}: {
  comment: Comment;
  /** 답글이면 아바타·본문을 한 단계 작게 */
  isReply?: boolean;
  canDelete: boolean;
  canReply: boolean;
  onReply: () => void;
  onDelete: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex gap-2.5">
      <Avatar nickname={comment.nickname} size="sm" className={cn(isReply && 'size-5')} />
      <div className="min-w-0 flex-1">
        <AuthorLine nickname={comment.nickname} isPremium={comment.is_premium} createdAt={comment.created_at} />
        <p
          className={cn(
            'mt-0.5 whitespace-pre-wrap break-words leading-relaxed text-foreground',
            isReply ? 'text-[13px]' : 'text-sm',
          )}
        >
          {comment.reply_to_nickname && (
            <span className="mr-1 font-medium text-primary">@{comment.reply_to_nickname}</span>
          )}
          {comment.content}
        </p>
        {(canReply || canDelete) && (
          <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
            {canReply && (
              <button onClick={onReply} className="py-0.5 font-medium transition-colors hover:text-foreground">
                답글
              </button>
            )}
            {canDelete && (
              <button onClick={onDelete} className="py-0.5 font-medium transition-colors hover:text-destructive">
                삭제
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
