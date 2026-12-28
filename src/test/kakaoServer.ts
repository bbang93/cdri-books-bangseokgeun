import { vi } from 'vitest';

type KakaoBook = Record<string, unknown>;

export const kakaoBook = (title: string, overrides: KakaoBook = {}): KakaoBook => ({
  title,
  authors: ['무라카미 하루키'],
  publisher: '민음사',
  contents: `${title} 소개`,
  url: `https://search.daum.net/search?w=bookpage&q=${title}`,
  // 실제 ISBN처럼 두 값 사이에만 공백이 있다.
  isbn: `ISBN10 ${title.replaceAll(' ', '')}`,
  thumbnail: '',
  price: 16000,
  sale_price: 13500,
  ...overrides,
});

/** 쪽 번호 순서대로 준 책 목록으로 응답하는 가짜 책 검색 서버 */
export function mockKakao(...pages: KakaoBook[][]) {
  const fetchMock = vi.fn(async (input: string) => {
    const page = Number(new URL(input, 'http://localhost').searchParams.get('page'));
    return Response.json({
      meta: { total_count: pages.flat().length, is_end: page >= pages.length },
      documents: pages[page - 1] ?? [],
    });
  });
  vi.stubGlobal('fetch', fetchMock);

  return {
    /** 마지막으로 보낸 검색 조건 */
    lastRequest: () =>
      Object.fromEntries(new URL(fetchMock.mock.lastCall![0], 'http://localhost').searchParams),
    requestCount: () => fetchMock.mock.calls.length,
  };
}
