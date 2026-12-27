import { createPersistedList } from './createPersistedList';

const MAX_HISTORY = 8;

const history = createPersistedList(
  'cdri-books:search-history',
  (value): value is string => typeof value === 'string',
);

export const useSearchHistory = () => history.useSelector((keywords) => keywords);

/** 최근 검색어가 앞에 온다. 이미 있으면 맨 앞으로 옮기고, 8개를 넘으면 오래된 것부터 지운다. */
export const addSearchHistory = (keyword: string) =>
  history.update((keywords) =>
    [keyword, ...keywords.filter((item) => item !== keyword)].slice(0, MAX_HISTORY),
  );

export const removeSearchHistory = (keyword: string) =>
  history.update((keywords) => keywords.filter((item) => item !== keyword));
