import type { Book } from '../domain/book';
import { createPersistedList } from './createPersistedList';

const isBook = (value: unknown): value is Book => {
  const book = value as Partial<Book> | null;
  return (
    typeof book?.id === 'string' &&
    typeof book.title === 'string' &&
    typeof book.publisher === 'string' &&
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

/**
 * 최근에 찜한 책이 앞에 온다.
 * 뒤집기가 아니라 원하는 상태를 받아, 다른 탭에서 먼저 찜한 책을 눌러도 도로 풀리지 않는다.
 */
export const setFavorite = (target: Book, isFavorite: boolean) =>
  favorites.update((books) => {
    if (books.some((book) => book.id === target.id) === isFavorite) return books;
    return isFavorite ? [target, ...books] : books.filter((book) => book.id !== target.id);
  });
