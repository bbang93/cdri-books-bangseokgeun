import { type MouseEvent, useLayoutEffect, useRef } from 'react';
import { PAGE_SIZE } from '../api/searchBooks';
import { BookList } from '../components/book/BookList';
import { EmptyState } from '../components/common/EmptyState';
import { ResultCount } from '../components/common/ResultCount';
import { useVisitState } from '../hooks/useVisitState';
import { useFavorites } from '../stores/favorites';
import styles from './Page.module.css';

export function FavoritesPage() {
  const favorites = useFavorites();
  // 찜 화면에서 메뉴를 다시 누르면 새 방문이므로 첫 10권부터 다시 보여 준다.
  const [visibleCount, setVisibleCount] = useVisitState('favorites', PAGE_SIZE);
  const { listRef, handleClickCapture } = useFocusAfterRemoval(favorites.length);

  return (
    <>
      <title>내가 찜한 책 - CERTICOS BOOKS</title>
      <h1 className={styles.title}>내가 찜한 책</h1>
      <div className={styles.count}>
        <ResultCount label="찜한 책" count={favorites.length} />
      </div>
      <div
        ref={listRef}
        tabIndex={-1}
        className={styles.result}
        onClickCapture={handleClickCapture}
      >
        {favorites.length === 0 ? (
          <EmptyState message="찜한 책이 없습니다." />
        ) : (
          <BookList
            books={favorites.slice(0, visibleCount)}
            hasMore={favorites.length > visibleCount}
            onLoadMore={() => setVisibleCount(visibleCount + PAGE_SIZE)}
          />
        )}
      </div>
    </>
  );
}

const DOUBLE_CLICK_MS = 300;
/** 손가락으로 두 번 누르면 자리가 조금 어긋난다. 책 한 줄은 100px이 넘어 옆 책과 섞이지 않는다. */
const SAME_SPOT_PX = 30;

/** 찜을 풀면 누른 버튼이 줄과 함께 사라지므로, 그 자리에 온 책의 찜 버튼으로 포커스를 옮긴다. */
function useFocusAfterRemoval(count: number) {
  const listRef = useRef<HTMLDivElement>(null);
  const clickedIndex = useRef(-1);
  const lastClick = useRef({ x: 0, y: 0, time: -Infinity });

  const getHearts = () => [
    ...(listRef.current?.querySelectorAll<HTMLElement>('button[aria-pressed]') ?? []),
  ];

  const handleClickCapture = (event: MouseEvent) => {
    const index = getHearts().findIndex((heart) => heart.contains(event.target as Node));
    if (index < 0) return;
    // 실수로 두 번 누르면 그사이 같은 자리에 온 다른 책까지 찜이 풀리므로 두 번째는 무시한다.
    // 키보드로 누른 클릭은 자리가 없고 detail이 0이라 여기에 걸리지 않는다.
    const { clientX: x, clientY: y, timeStamp: time } = event;
    const last = lastClick.current;
    const isSameSpot = Math.hypot(x - last.x, y - last.y) < SAME_SPOT_PX;
    if (event.detail > 0 && isSameSpot && time - last.time < DOUBLE_CLICK_MS) {
      event.stopPropagation();
      return;
    }
    lastClick.current = { x, y, time };
    clickedIndex.current = index;
  };

  useLayoutEffect(() => {
    if (clickedIndex.current < 0) return;
    const hearts = getHearts();
    const next = hearts[clickedIndex.current] ?? hearts.at(-1) ?? listRef.current;
    next?.focus();
    clickedIndex.current = -1;
  }, [count]);

  return { listRef, handleClickCapture };
}
