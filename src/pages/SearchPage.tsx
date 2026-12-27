import { useLocation } from 'react-router';
import { ApiError, type BookQuery } from '../api/searchBooks';
import { BookList } from '../components/book/BookList';
import { BookListSkeleton } from '../components/book/BookListSkeleton';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { LoadMore } from '../components/common/LoadMore';
import { ResultCount } from '../components/common/ResultCount';
import { DetailSearch } from '../components/search/DetailSearch';
import { SearchBox } from '../components/search/SearchBox';
import { useBookQuery } from '../hooks/useBookQuery';
import { useBookSearch } from '../hooks/useBookSearch';
import styles from './Page.module.css';

export function SearchPage() {
  const { query, search } = useBookQuery();
  const { key: navigationKey } = useLocation();
  const detailQuery = query?.target && { keyword: query.keyword, target: query.target };

  return (
    <>
      <title>{query ? `${query.keyword} - CERTICOS BOOKS` : 'CERTICOS BOOKS'}</title>
      <h1 className={styles.title}>도서 검색</h1>
      <div className={styles.searchForm}>
        {/* 검색할 때마다 key가 바뀌어 주소의 조건으로 새로 시작한다. 상세 검색을 하면 비워진다. */}
        <SearchBox
          key={navigationKey}
          initialKeyword={detailQuery ? '' : (query?.keyword ?? '')}
          onSearch={(keyword) => search({ keyword })}
        />
        {/* 팝업은 열릴 때마다 주소의 조건으로 시작한다. 전체 검색 중이면 비어 있다. */}
        <DetailSearch initialQuery={detailQuery} onSearch={search} />
      </div>
      {/* 오류가 난 검색어를 다시 검색하면 key가 바뀌어 새로 요청한다. */}
      <SearchResult key={`result-${navigationKey}`} query={query} />
    </>
  );
}

function SearchResult({ query }: { query: BookQuery | null }) {
  const result = useBookSearch(query);
  const { data, error } = result;
  const books = data?.books ?? [];

  const renderBody = () => {
    if (result.isLoading) return <BookListSkeleton />;
    if (error && !data) {
      return (
        <EmptyState
          message={getErrorMessage(error)}
          action={<Button onClick={() => result.refetch()}>다시 시도</Button>}
        />
      );
    }
    if (books.length === 0) return <EmptyState message="검색된 결과가 없습니다." />;
    return (
      <>
        <BookList books={books} />
        {result.hasNextPage && (
          <LoadMore
            onLoadMore={() => result.fetchNextPage()}
            isLoading={result.isFetchingNextPage}
            isError={result.isFetchNextPageError}
          />
        )}
      </>
    );
  };

  return (
    <section aria-label="도서 검색 결과">
      <div className={styles.count}>
        <ResultCount label="도서 검색 결과" count={query ? data?.totalCount : 0} />
      </div>
      {renderBody()}
    </section>
  );
}

function getErrorMessage(error: Error) {
  if (error instanceof ApiError && error.status === 401) {
    return 'API 키를 확인해 주세요. .env의 KAKAO_REST_API_KEY를 채운 뒤 서버를 다시 켜야 합니다.';
  }
  return '책을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
}
