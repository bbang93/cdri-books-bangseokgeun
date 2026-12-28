export type Book = {
  id: string;
  title: string;
  authors: string[];
  publisher: string;
  contents: string;
  /** 다음 책 상세 페이지 */
  url: string;
  thumbnail: string;
  price: number;
  /** 할인이 없으면 null */
  salePrice: number | null;
};

export const formatPrice = (price: number) =>
  price > 0 ? `${price.toLocaleString('ko-KR')}원` : '가격 미정';

/**
 * 카카오 썸네일(120px)은 펼친 화면(210px)에서 흐리게 보인다.
 * 썸네일 주소의 fname에 들어 있는 원본 표지 주소를 꺼내 쓴다.
 */
export function getOriginalCover(thumbnail: string) {
  if (!URL.canParse(thumbnail)) return thumbnail;
  const original = new URL(thumbnail).searchParams.get('fname');
  return original?.replace(/^http:/, 'https:') || thumbnail;
}
