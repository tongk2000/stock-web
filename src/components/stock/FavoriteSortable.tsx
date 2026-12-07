'use client';

/**
 * FavoriteSortable
 *
 * 관심 종목을 끌어서 순서를 바꾸는 틀입니다(@dnd-kit). 홈 시세 카드(그리드)와 사이드바 목록이 같이 씁니다.
 * 놓으면 `useFavorites().reorderFavorites`로 저장합니다.
 *
 *   - 마우스: 6px 넘게 끌면 시작(그 전에 떼면 그냥 클릭)
 *   - 터치: 250ms 누르고 있으면 시작(그 전에 움직이면 스크롤). 잡히면 카드가 떠오르고(`isDragging`) 진동(되는 기기만).
 *     iOS 길게 누르기 메뉴·글자 선택, 안드로이드 컨텍스트 메뉴는 끈다
 *   - 키보드: 항목에서 Space로 잡고 화살표로 옮겨 Space·Enter로 놓는다(Enter로 잡지 않아 링크는 그대로 열린다)
 *   - 한 번 잡힌 뒤의 클릭은 막는다(카드가 링크라 놓는 순간 종목으로 넘어가지 않게). 끌지 않고 그냥 떼도 마찬가지다.
 *     iOS는 길게 누른 뒤 떼면 click을 늦게 보내 타이머로는 못 막았다. 그래서 다음 누름(pointerdown)에서 푼다
 */

import { useRef } from 'react';
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useFavorites, type FavoriteStock } from '@/contexts/FavoritesContext';

export type SortableItemProps = {
  ref: (node: HTMLElement | null) => void;
  style: React.CSSProperties;
  /** 끄는 손잡이가 될 요소에 펼친다(role은 빼 두었다: 카드가 링크라 버튼으로 읽히지 않게) */
  handleProps: React.HTMLAttributes<HTMLElement>;
  isDragging: boolean;
};

/** 손잡이 요소에 더할 클래스: iOS 길게 누르기 메뉴·글자 선택을 끈다 */
export const dragHandleClass = 'select-none [-webkit-touch-callout:none] [-webkit-user-select:none]';

/** 잡힌 항목의 모양: 살짝 커지고 그림자·테두리로 떠오른다(길게 눌러 잡힌 것을 알 수 있게) */
export const draggingClass = 'cursor-grabbing scale-[1.04] shadow-lg ring-2 ring-primary/40';

const KEYBOARD_CODES = { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] };

export function FavoriteSortable({
  layout,
  className,
  renderItem,
}: {
  layout: 'grid' | 'list';
  className?: string;
  renderItem: (stock: FavoriteStock, sortable: SortableItemProps) => React.ReactNode;
}) {
  const { favorites, reorderFavorites } = useFavorites();
  const justDragged = useRef(false);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: KEYBOARD_CODES,
    }),
  );

  function handleDragStart() {
    justDragged.current = true;
    try {
      navigator.vibrate?.(15);
    } catch {}
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const codes = favorites.map((f) => f.code);
    const from = codes.indexOf(String(active.id));
    const to = codes.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    codes.splice(to, 0, ...codes.splice(from, 1));
    reorderFavorites(codes);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={favorites.map((f) => f.code)}
        strategy={layout === 'grid' ? rectSortingStrategy : verticalListSortingStrategy}
      >
        <div
          className={className}
          onPointerDownCapture={() => {
            justDragged.current = false;
          }}
          onClickCapture={(e) => {
            if (!justDragged.current) return;
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          {favorites.map((stock) => (
            <SortableItem key={stock.code} stock={stock} renderItem={renderItem} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function SortableItem({
  stock,
  renderItem,
}: {
  stock: FavoriteStock;
  renderItem: (stock: FavoriteStock, sortable: SortableItemProps) => React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: stock.code,
  });
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { role, ...restAttributes } = attributes;

  return renderItem(stock, {
    ref: setNodeRef,
    style: {
      transform: CSS.Translate.toString(transform),
      transition,
      position: 'relative',
      zIndex: isDragging ? 10 : undefined,
    },
    handleProps: {
      ...restAttributes,
      ...listeners,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    },
    isDragging,
  });
}
