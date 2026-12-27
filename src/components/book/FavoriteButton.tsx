import type { Book } from '../../domain/book';
import { toggleFavorite, useIsFavorite } from '../../stores/favorites';
import { HeartIcon } from '../common/icons';
import styles from './FavoriteButton.module.css';

export function FavoriteButton({ book }: { book: Book }) {
  const isFavorite = useIsFavorite(book.id);

  return (
    <button
      type="button"
      aria-label={`${book.title} 찜하기`}
      aria-pressed={isFavorite}
      className={styles.button}
      onClick={() => toggleFavorite(book)}
    >
      <HeartIcon className={styles.icon} />
    </button>
  );
}
