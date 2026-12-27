import { type InfiniteData, skipToken, useInfiniteQuery } from '@tanstack/react-query';
import type { Book } from '../domain/book';
import { type BookPage, type BookQuery, MAX_PAGE, searchBooks } from '../api/searchBooks';

export const useBookSearch = (query: BookQuery | null) =>
  useInfiniteQuery({
    queryKey: ['books', query],
    queryFn: query
      ? ({ pageParam, signal }) => searchBooks({ ...query, page: pageParam, signal })
      : skipToken,
    initialPageParam: 1,
    getNextPageParam: (lastPage, _pages, page) =>
      lastPage.isEnd || page >= MAX_PAGE ? undefined : page + 1,
    select: mergePages,
  });

// 카카오 검색은 앞 페이지에 나온 책을 뒤 페이지에서 다시 주기도 해서 id로 한 번만 남긴다.
function mergePages({ pages }: InfiniteData<BookPage>) {
  const books = new Map<string, Book>();
  for (const book of pages.flatMap((page) => page.books)) {
    if (!books.has(book.id)) books.set(book.id, book);
  }
  return { books: [...books.values()], totalCount: pages[0].totalCount };
}
