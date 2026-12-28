import type { Book } from '../../domain/book';
import { setFavorite, useIsFavorite } from '../../stores/favorites';
import { HeartIcon } from '../common/icons';
import styles from './FavoriteButton.module.css';

export function FavoriteButton({ book }: { book: Book }) {
  const isFavorite = useIsFavorite(book.id);

  return (
    <button
      type="button"
      aria-label={`${book.title} 찜하기`}
      aria-pressed={isFavorite}
      className={`touchArea ${styles.button}`}
      onClick={() => setFavorite(book, !isFavorite)}
      onKeyDown={(event) => {
        // Enter를 누르고 있으면 클릭이 반복되어, 찜 화면에서 책이 줄줄이 풀린다.
        if (event.key === 'Enter' && event.repeat) event.preventDefault();
      }}
    >
      <HeartIcon className={styles.icon} />
    </button>
  );
}
