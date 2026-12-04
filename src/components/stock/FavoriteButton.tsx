/**
 * FavoriteButton
 *
 * 종목 즐겨찾기 추가/해제 토글 버튼입니다.
 * 종목 상세 페이지 머리의 오른쪽 끝에 보조 버튼 모양으로 놓이고, 켜지면 별이 amber로 채워집니다.
 * FavoritesContext를 통해 즐겨찾기 상태를 전역 관리합니다.
 */

'use client';

import { Star } from 'lucide-react';
import { useFavorites } from '@/contexts/FavoritesContext';
import { cn } from '@/lib/utils';

interface Props {
  code: string;
  name: string;
}

export function FavoriteButton({ code, name }: Props) {
  const { isFavorite, addFavorite, removeFavorite } = useFavorites();
  const favorited = isFavorite(code);

  return (
    <button
      type="button"
      onClick={() =>
        favorited ? removeFavorite(code) : addFavorite({ code, name })
      }
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent"
      aria-label={favorited ? '즐겨찾기 해제' : '즐겨찾기 추가'}
      aria-pressed={favorited}
    >
      <Star
        className={cn(
          'size-4',
          favorited ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground',
        )}
      />
      {favorited ? '즐겨찾기 해제' : '즐겨찾기'}
    </button>
  );
}
