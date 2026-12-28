import { useState } from 'react';
import { Link } from 'react-router';
import type { BookQuery } from '../../api/searchBooks';
import { getAuthorOfMonth, getShortTitle, pickWorks } from '../../domain/authorOfMonth';
import { toSearchParams } from '../../hooks/useBookQuery';
import { useBookSearch } from '../../hooks/useBookSearch';
import { CoverImage } from './CoverImage';
import { FavoriteButton } from './FavoriteButton';
import styles from './AuthorOfMonth.module.css';

const BOOK_COUNT = 5;

type AuthorOfMonthProps = { onMore: () => void };

/** 첫 화면의 빈 안내 아래에 이달에 태어난 작가의 책을 보여 준다. 책을 받지 못하면 나타나지 않는다. */
export function AuthorOfMonth({ onMore }: AuthorOfMonthProps) {
  const [{ month, author }] = useState(() => getAuthorOfMonth(new Date()));
  const query: BookQuery = { keyword: author, target: 'person' };
  // 저자명 상세 검색과 같은 요청이라, 「더 보기」를 누르면 받아 둔 결과를 그대로 쓴다.
  const { data } = useBookSearch(query);
  const books = pickWorks(data?.books ?? [], author, BOOK_COUNT);
  if (books.length === 0) return null;

  return (
    <section aria-labelledby="author-of-month" className={styles.root}>
      <div className={styles.header}>
        <h2 id="author-of-month" className={styles.title}>
          {month}월에 태어난 작가, {author}
        </h2>
        <Link
          to={{ search: `?${toSearchParams(query)}` }}
          aria-label="작가의 책 더 보기"
          onClick={onMore}
          className={`touchArea ${styles.more}`}
        >
          <span className={styles.moreTarget}>작가의 책 </span>더 보기
        </Link>
      </div>
      <ul className={styles.books}>
        {books.map((book) => (
          <li key={book.id} className={styles.book}>
            <div className={styles.cover}>
              <CoverImage thumbnail={book.thumbnail} isLarge />
              <div className={styles.favorite}>
                <FavoriteButton book={book} />
              </div>
            </div>
            <a href={book.url} target="_blank" rel="noreferrer" className={styles.link}>
              {getShortTitle(book.title)}
              <span className="srOnly"> (새 탭)</span>
            </a>
            <span className={styles.publisher}>{book.publisher}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
