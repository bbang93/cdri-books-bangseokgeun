import { useSearchParams } from 'react-router';
import type { BookQuery, SearchTarget } from '../api/searchBooks';

const TARGETS: readonly string[] = ['title', 'person', 'publisher'] satisfies SearchTarget[];
const isTarget = (value: string | null): value is SearchTarget =>
  value !== null && TARGETS.includes(value);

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

  const search = ({ keyword, target }: BookQuery) =>
    setParams(target ? { q: keyword, target } : { q: keyword });

  return { query, search };
}
