import type { Book } from '../domain/book';

export const SEARCH_TARGETS = ['title', 'person', 'publisher'] as const;
export type SearchTarget = (typeof SEARCH_TARGETS)[number];

/** target 이 없으면 전체 검색, 있으면 상세 검색 */
export type BookQuery = { keyword: string; target?: SearchTarget };

export type BookPage = { books: Book[]; totalCount: number; isEnd: boolean };

export const PAGE_SIZE = 10;
/** 이보다 훨씬 긴 검색어는 주소가 너무 길어 요청이 거절된다 */
export const MAX_KEYWORD_LENGTH = 100;
/** 카카오 책 검색이 허용하는 마지막 페이지 번호 */
export const MAX_PAGE = 50;

const TIMEOUT_MS = 10_000;

type KakaoBook = {
  title: string;
  authors: string[];
  publisher: string;
  contents: string;
  url: string;
  isbn: string;
  thumbnail: string;
  price: number;
  sale_price: number;
};

type KakaoBookResponse = {
  meta: { total_count: number; is_end: boolean };
  documents: KakaoBook[];
};

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`책 검색 요청 실패 (${status})`);
    this.name = 'ApiError';
    this.status = status;
  }
}

type SearchBooksParams = BookQuery & { page: number; signal?: AbortSignal };

export async function searchBooks({
  keyword,
  target,
  page,
  signal,
}: SearchBooksParams): Promise<BookPage> {
  const params = new URLSearchParams({
    query: keyword,
    page: String(page),
    size: String(PAGE_SIZE),
  });
  if (target) params.set('target', target);

  // 응답이 오지 않으면 로딩 화면이 끝나지 않으므로 시간을 정해 두고 실패로 알린다.
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const response = await fetch(`/api/books?${params}`, {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok) throw new ApiError(response.status);

  const { meta, documents }: KakaoBookResponse = await response.json();
  return {
    books: documents.map(toBook),
    totalCount: meta.total_count,
    isEnd: meta.is_end,
  };
}

function toBook(book: KakaoBook): Book {
  return {
    // "ISBN10 ISBN13" 처럼 함께 올 수 있어 마지막 값(ISBN13)을 쓴다. 없으면 상세 주소로 구분한다.
    id: book.isbn.trim().split(' ').at(-1) || book.url,
    title: decodeEntities(book.title),
    authors: book.authors.map(decodeEntities),
    publisher: decodeEntities(book.publisher),
    contents: toIntro(book.contents),
    url: book.url,
    thumbnail: book.thumbnail,
    price: book.price,
    // 할인가가 없으면 -1이 온다. 정가와 같거나 더 비싼 값이 오는 책도 있어 할인으로 보지 않는다.
    salePrice: book.sale_price > 0 && book.sale_price < book.price ? book.sale_price : null,
  };
}

/** "&lt;어둠의 저편&gt;"처럼 HTML 기호로 바뀌어 온 글자를 되돌린다. textarea 안에서는 태그가 실행되지 않는다. */
function decodeEntities(text: string) {
  const textarea = document.createElement('textarea');
  textarea.innerHTML = text;
  return textarea.value;
}

/** 카카오는 책 소개를 앞부분만 잘라서 준다. 문장 중간에서 끊겼으면 말줄임표를 붙인다. */
function toIntro(contents: string) {
  const intro = decodeEntities(contents).trim();
  return !intro || /[.!?…"'”’)\]』」>]$/.test(intro) ? intro : `${intro}…`;
}
