import type { Book } from './book';

/** 1월부터 12월까지, 그달에 태어난 작가 */
const AUTHORS_BY_BIRTH_MONTH = [
  '무라카미 하루키', // 1949-01-12
  '존 스타인벡', // 1902-02-27
  '필립 로스', // 1933-03-19
  '밀란 쿤데라', // 1929-04-01
  '대프니 듀 모리에', // 1907-05-13
  '다자이 오사무', // 1909-06-19
  '헤르만 헤세', // 1877-07-02
  '파울로 코엘료', // 1947-08-24
  '베르나르 베르베르', // 1961-09-18
  '이탈로 칼비노', // 1923-10-15
  '한강', // 1970-11-27
  '제인 오스틴', // 1775-12-16
];

export function getAuthorOfMonth(date: Date) {
  return { month: date.getMonth() + 1, author: AUTHORS_BY_BIRTH_MONTH[date.getMonth()] };
}

/** 그 작가의 표지 있는 책을 고르되, 판이나 권만 다른 같은 작품은 하나만 남긴다. */
export function pickWorks(books: Book[], author: string, count: number) {
  const works = new Map<string, Book>();
  for (const book of books) {
    const work = getWorkTitle(book.title);
    if (book.thumbnail && book.authors.includes(author) && !works.has(work)) works.set(work, book);
  }
  return [...works.values()].slice(0, count);
}

/** "데미안: 오리지널 초판본 표지디자인", "엠마 제1권", "엠마 하", "나를 보내지마"처럼 판·권 표기와 띄어쓰기를 뺀 제목 */
function getWorkTitle(title: string) {
  const work = title
    .replace(/^\[[^\]]*\]/, '')
    .replace(/\(.*|:.*(판|표지|에디션).*/, '')
    .replace(/(\s제)?\s?\d+\s?권\s*$|\s(제?\s?\d+|[상중하]권?)\s*$/, '')
    .replace(/\s/g, '');
  return work || title;
}

/** "상실의 시대(원제: 노르웨이의 숲)"처럼 뒤에 붙는 판 정보를 뺀다. 표지 아래 좁은 칸에서 줄바꿈을 줄인다. */
export const getShortTitle = (title: string) => title.replace(/\s*\(.*\)$/, '') || title;
