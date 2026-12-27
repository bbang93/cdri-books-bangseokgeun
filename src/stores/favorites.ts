import type { Book } from '../domain/book';
import { createPersistedList } from './createPersistedList';

const isBook = (value: unknown): value is Book => {
  const book = value as Partial<Book> | null;
  return (
    typeof book?.id === 'string' &&
    typeof book.title === 'string' &&
    typeof book.contents === 'string' &&
    typeof book.url === 'string' &&
    typeof book.thumbnail === 'string' &&
    typeof book.price === 'number' &&
    (book.salePrice === null || typeof book.salePrice === 'number') &&
    Array.isArray(book.authors)
  );
};

// 요구사항대로 찜한 시점의 책 정보를 통째로 저장한다. 이후 API 결과와 다를 수 있다.
const favorites = createPersistedList('cdri-books:favorites', isBook);

export const useFavorites = () => favorites.useSelector((books) => books);

export const useIsFavorite = (id: string) =>
  favorites.useSelector((books) => books.some((book) => book.id === id));

/** 최근에 찜한 책이 앞에 온다. */
export const toggleFavorite = (target: Book) =>
  favorites.update((books) =>
    books.some((book) => book.id === target.id)
      ? books.filter((book) => book.id !== target.id)
      : [target, ...books],
  );
