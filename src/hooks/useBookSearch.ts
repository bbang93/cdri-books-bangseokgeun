import {
  type InfiniteData,
  skipToken,
  useInfiniteQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { Book } from '../domain/book';
import { type BookPage, type BookQuery, MAX_PAGE, searchBooks } from '../api/searchBooks';

const REFRESH_AFTER_MS = 5 * 60 * 1000;

const getQueryKey = (query: BookQuery | null) => ['books', query];

export const useBookSearch = (query: BookQuery | null) =>
  useInfiniteQuery({
    queryKey: getQueryKey(query),
    queryFn: query
      ? ({ pageParam, signal }) => searchBooks({ ...query, page: pageParam, signal })
      : skipToken,
    initialPageParam: 1,
    getNextPageParam: (lastPage, _pages, page) =>
      lastPage.isEnd || page >= MAX_PAGE ? undefined : page + 1,
    select: mergePages,
  });

/**
 * 받아 둔 결과는 뒤로 왔을 때 그대로 보여 준다(App의 staleTime).
 * 직접 검색했을 때만, 받지 못했거나 오래된 결과를 비우고 첫 페이지부터 새로 받는다.
 */
export function useRefreshSearch() {
  const queryClient = useQueryClient();
  return (query: BookQuery) =>
    queryClient.resetQueries({
      queryKey: getQueryKey(query),
      exact: true,
      predicate: ({ state }) =>
        state.data ? Date.now() - state.dataUpdatedAt > REFRESH_AFTER_MS : state.status === 'error',
    });
}

// 카카오 검색은 앞 페이지에 나온 책을 뒤 페이지에서 다시 주기도 해서 id로 한 번만 남긴다.
function mergePages({ pages }: InfiniteData<BookPage>) {
  const books = new Map<string, Book>();
  for (const book of pages.flatMap((page) => page.books)) {
    if (!books.has(book.id)) books.set(book.id, book);
  }
  return {
    books: [...books.values()],
    totalCount: pages[0].totalCount,
    /** 더 있지만 카카오가 주는 마지막 페이지까지 다 본 상태 */
    isLimitReached: pages.length >= MAX_PAGE && !pages[pages.length - 1].isEnd,
  };
}
