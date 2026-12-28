import { useSearchParams } from 'react-router';
import { type BookQuery, SEARCH_TARGETS, type SearchTarget } from '../api/searchBooks';

const isTarget = (value: string | null): value is SearchTarget =>
  SEARCH_TARGETS.some((target) => target === value);

/** 검색 조건을 주소의 ?q=…&target=… 로 바꾼다. */
export const toSearchParams = ({ keyword, target }: BookQuery) =>
  new URLSearchParams(target ? { q: keyword, target } : { q: keyword });

/**
 * 검색 조건은 주소(?q=검색어&target=항목)에만 둔다.
 * 값이 한 벌뿐이라 전체 검색과 상세 검색이 함께 켜질 수 없고, 새로고침·뒤로 가기에도 유지된다.
 */
export function useBookQuery() {
  const [params, setParams] = useSearchParams();
  const keyword = params.get('q')?.trim();
  const target = params.get('target');

  const query: BookQuery | null = keyword
    ? { keyword, target: isTarget(target) ? target : undefined }
    : null;

  const search = (next: BookQuery) =>
    setParams(toSearchParams(next), {
      // 같은 조건을 다시 검색하면 방문 기록을 쌓지 않아, 뒤로 가기가 제자리에서 헛돌지 않는다.
      replace: next.keyword === query?.keyword && next.target === query.target,
    });

  return { query, search };
}
