import { memo, useId, useState } from 'react';
import { type Book, formatPrice, getOriginalCover } from '../../domain/book';
import { Button, ExternalLinkButton } from '../common/Button';
import { ChevronIcon } from '../common/icons';
import { FavoriteButton } from './FavoriteButton';
import styles from './BookItem.module.css';

/**
 * 접힌 모습과 펼친 모습이 같은 요소를 쓰고 배치만 CSS로 바꾼다.
 * 상세보기 버튼이 그대로 남아 있어 펼치고 접어도 포커스가 유지된다.
 */
export const BookItem = memo(function BookItem({ book }: { book: Book }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const detailId = useId();

  return (
    <li className={styles.root} data-expanded={isExpanded}>
      <Cover book={book} isLarge={isExpanded} />
      <div className={styles.info}>
        <div className={styles.heading}>
          <h2 className={styles.title}>{book.title}</h2>
          {book.authors.length > 0 && (
            <span className={styles.authors}>{book.authors.join(', ')}</span>
          )}
        </div>
        {isExpanded && (
          <div id={detailId}>
            <h3 className={styles.introTitle}>책 소개</h3>
            <p className={styles.intro}>{book.contents || '등록된 책 소개가 없습니다.'}</p>
          </div>
        )}
      </div>
      {isExpanded ? (
        <PriceDetail price={book.price} salePrice={book.salePrice} />
      ) : (
        <strong className={styles.price}>{formatPrice(book.salePrice ?? book.price)}</strong>
      )}
      <ExternalLinkButton href={book.url} className={styles.buy}>
        구매하기
      </ExternalLinkButton>
      <Button
        variant="gray"
        aria-expanded={isExpanded}
        aria-controls={isExpanded ? detailId : undefined}
        className={styles.toggle}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        상세보기
        <ChevronIcon className={styles.chevron} />
      </Button>
    </li>
  );
});

function Cover({ book, isLarge }: { book: Book; isLarge: boolean }) {
  return (
    // 원본 표지를 받는 동안, 또는 받지 못했을 때 이미 받은 썸네일이 뒤에 보인다.
    <div
      className={styles.cover}
      style={isLarge ? { backgroundImage: `url("${book.thumbnail}")` } : undefined}
    >
      {book.thumbnail && (
        <img
          src={isLarge ? getOriginalCover(book.thumbnail) : book.thumbnail}
          alt=""
          loading="lazy"
        />
      )}
      <div className={styles.favorite}>
        <FavoriteButton book={book} />
      </div>
    </div>
  );
}

function PriceDetail({ price, salePrice }: Pick<Book, 'price' | 'salePrice'>) {
  return (
    <dl className={styles.priceDetail}>
      <div>
        <dt>원가</dt>
        <dd className={salePrice === null ? styles.finalPrice : styles.originalPrice}>
          {formatPrice(price)}
        </dd>
      </div>
      {salePrice !== null && (
        <div>
          <dt>할인가</dt>
          <dd className={styles.finalPrice}>{formatPrice(salePrice)}</dd>
        </div>
      )}
    </dl>
  );
}
