import { useLayoutEffect, useRef } from 'react';
import type { Book } from '../../domain/book';
import { LoadMore, type LoadMoreProps } from '../common/LoadMore';
import { BookItem } from './BookItem';

type BookListProps = LoadMoreProps & { books: Book[]; hasMore: boolean };

/** 끝까지 내리면 다음 책이 이어지는 목록 */
export function BookList({ books, hasMore, ...loadMoreProps }: BookListProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const isMoreFocused = useRef(false);
  const previousCount = useRef(books.length);

  // 「더 보기」에 포커스가 있을 때 책이 늘어나면, 버튼 앞에 생긴 새 책을 건너뛰지 않게 그 첫 책으로 옮긴다.
  // 겹친 책만 와서 버튼만 사라지면 마지막 책으로 옮긴다.
  useLayoutEffect(() => {
    const list = listRef.current;
    const next = list?.children[previousCount.current] ?? (hasMore ? null : list?.lastElementChild);
    if (next instanceof HTMLElement && isMoreFocused.current) {
      next.tabIndex = -1;
      next.focus({ preventScroll: true });
      isMoreFocused.current = false;
    }
    previousCount.current = books.length;
  }, [books.length, hasMore]);

  return (
    <>
      <ul ref={listRef}>
        {books.map((book) => (
          <BookItem key={book.id} book={book} />
        ))}
      </ul>
      {hasMore && (
        <div
          onFocus={() => {
            isMoreFocused.current = true;
          }}
          onBlur={() => {
            isMoreFocused.current = false;
          }}
        >
          <LoadMore
            // 목록이 늘어날 때마다 새로 관찰해, 아직 화면 안에 있으면 이어서 부른다.
            key={books.length}
            {...loadMoreProps}
          />
        </div>
      )}
    </>
  );
}
