import { useState } from 'react';
import { PAGE_SIZE } from '../api/searchBooks';
import { BookList } from '../components/book/BookList';
import { EmptyState } from '../components/common/EmptyState';
import { LoadMore } from '../components/common/LoadMore';
import { ResultCount } from '../components/common/ResultCount';
import { useFavorites } from '../stores/favorites';
import styles from './Page.module.css';

export function FavoritesPage() {
  const favorites = useFavorites();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  return (
    <>
      <title>내가 찜한 책 - CERTICOS BOOKS</title>
      <h1 className={styles.title}>내가 찜한 책</h1>
      <div className={styles.count}>
        <ResultCount label="찜한 책" count={favorites.length} />
      </div>
      {favorites.length === 0 ? (
        <EmptyState message="찜한 책이 없습니다." />
      ) : (
        <BookList books={favorites.slice(0, visibleCount)} />
      )}
      {favorites.length > visibleCount && (
        <LoadMore
          // 목록이 늘어날 때마다 새로 관찰해, 아직 화면 안에 있으면 이어서 부른다.
          key={visibleCount}
          onLoadMore={() => setVisibleCount(visibleCount + PAGE_SIZE)}
        />
      )}
    </>
  );
}
