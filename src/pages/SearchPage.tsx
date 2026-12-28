import { useRef } from 'react';
import { useLocation } from 'react-router';
import { ApiError, type BookQuery, MAX_PAGE, PAGE_SIZE } from '../api/searchBooks';
import { AuthorOfMonth } from '../components/book/AuthorOfMonth';
import { BookListSkeleton } from '../components/book/BookListSkeleton';
import { BookList } from '../components/book/BookList';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ResultCount } from '../components/common/ResultCount';
import { DetailSearch } from '../components/search/DetailSearch';
import { SearchBox } from '../components/search/SearchBox';
import { useBookQuery } from '../hooks/useBookQuery';
import { useBookSearch, useRefreshSearch } from '../hooks/useBookSearch';
import styles from './Page.module.css';

export function SearchPage() {
  const { query, search } = useBookQuery();
  const refreshSearch = useRefreshSearch();
  const { key: navigationKey } = useLocation();
  const resultRef = useRef<HTMLElement>(null);
  const detailQuery = query?.target && { keyword: query.keyword, target: query.target };

  const handleSearch = (next: BookQuery) => {
    search(next);
    refreshSearch(next);
  };

  /** 결과 영역으로 포커스를 옮긴다. 폰에서는 화면 키보드도 함께 닫힌다. */
  const focusResult = () => resultRef.current?.focus({ preventScroll: true });

  return (
    <>
      <title>{query ? `${query.keyword} - CERTICOS BOOKS` : 'CERTICOS BOOKS'}</title>
      <h1 className={styles.title}>도서 검색</h1>
      <div className={styles.searchForm}>
        {/* 검색할 때마다 key가 바뀌어 주소의 조건으로 새로 시작한다. 상세 검색을 하면 비워진다. */}
        <SearchBox
          key={navigationKey}
          initialKeyword={detailQuery ? '' : (query?.keyword ?? '')}
          onSearch={(keyword) => {
            focusResult();
            handleSearch({ keyword });
          }}
        />
        {/* 팝업은 열릴 때마다 주소의 조건으로 시작한다. 전체 검색 중이면 비어 있다. */}
        <DetailSearch initialQuery={detailQuery} onSearch={handleSearch} />
      </div>
      <section ref={resultRef} tabIndex={-1} aria-label="도서 검색 결과" className={styles.result}>
        {/* 다시 시도하면 누른 버튼이 사라지므로 포커스를 결과 영역에 둔다. */}
        <SearchResult query={query} onRetry={focusResult} />
      </section>
      {!query && <AuthorOfMonth onMore={focusResult} />}
    </>
  );
}

type SearchResultProps = { query: BookQuery | null; onRetry: () => void };

function SearchResult({ query, onRetry }: SearchResultProps) {
  const result = useBookSearch(query);
  const { key: navigationKey } = useLocation();
  const { data, error } = result;
  const books = data?.books ?? [];

  const retry = () => {
    onRetry();
    result.refetch();
  };

  const renderBody = () => {
    if (result.isLoading) return <BookListSkeleton />;
    if (error && !data) {
      return (
        <EmptyState
          role="alert"
          message={getErrorMessage(error)}
          action={<Button onClick={retry}>다시 시도</Button>}
        />
      );
    }
    if (books.length === 0) return <EmptyState message="검색된 결과가 없습니다." />;
    return (
      <>
        <BookList
          // 다른 검색으로 바뀌면 포커스를 옮기려고 기억한 책 수도 새로 시작한다.
          key={navigationKey}
          books={books}
          hasMore={result.hasNextPage}
          onLoadMore={() => result.fetchNextPage()}
          isLoading={result.isFetchingNextPage}
          isError={result.isFetchNextPageError}
        />
        {data?.isLimitReached && (
          <p className={styles.limit}>
            한 번에 {MAX_PAGE * PAGE_SIZE}권까지 볼 수 있습니다. 검색어를 더 자세히 입력해 보세요.
          </p>
        )}
      </>
    );
  };

  return (
    <>
      <div className={styles.count}>
        <ResultCount label="도서 검색 결과" count={query ? data?.totalCount : 0} />
      </div>
      {renderBody()}
    </>
  );
}

function getErrorMessage(error: Error) {
  if (error instanceof ApiError && error.status === 401) {
    return 'API 키를 확인해 주세요. .env의 KAKAO_REST_API_KEY를 채운 뒤 서버를 다시 켜야 합니다.';
  }
  return '책을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
}
