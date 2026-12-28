import { Fragment, memo, type MouseEvent, type RefObject, useId, useRef } from 'react';
import { flushSync } from 'react-dom';
import { type Book, formatPrice } from '../../domain/book';
import { useVisitState } from '../../hooks/useVisitState';
import { Button, ExternalLinkButton } from '../common/Button';
import { ChevronIcon } from '../common/icons';
import { animateToggle } from './animateToggle';
import { CoverImage } from './CoverImage';
import { FavoriteButton } from './FavoriteButton';
import styles from './BookItem.module.css';

/**
 * 접힌 모습과 펼친 모습이 같은 요소를 쓰고 배치만 CSS로 바꾼다.
 * 상세보기 버튼이 그대로 남아 있어 펼치고 접어도 포커스가 유지된다.
 */
export const BookItem = memo(function BookItem({ book }: { book: Book }) {
  // 뒤로 왔을 때 접혀 있으면 위쪽 높이가 줄어 보던 책이 달라지므로 펼친 상태를 기억한다.
  const [isExpanded, setIsExpanded] = useVisitState(`expanded ${book.id}`, false);
  const detailId = useId();
  const rootRef = useRef<HTMLLIElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);

  const toggle = ({ currentTarget: button }: MouseEvent<HTMLElement>) => {
    const row = rootRef.current;
    const cover = coverRef.current;
    if (!row || !cover) return;

    animateToggle(row, cover, () => {
      flushSync(() => setIsExpanded(!isExpanded));
      // 폰에서 긴 책 소개를 접으면 보던 책이 화면 위로 사라질 수 있어 다시 보이게 한다.
      if (isExpanded) row.scrollIntoView({ block: 'nearest' });
      // 키보드로 펼치면 아래로 밀려난 버튼이 화면 밖에 남지 않게 한다.
      else if (button.matches(':focus-visible')) button.scrollIntoView({ block: 'nearest' });
    });
  };

  return (
    <li ref={rootRef} className={styles.root} data-expanded={isExpanded}>
      <Cover ref={coverRef} book={book} isLarge={isExpanded} />
      <div className={styles.info}>
        <div className={styles.heading}>
          <h2 className={styles.title}>
            <Title text={book.title} />
          </h2>
          {book.authors.length > 0 && (
            <span className={styles.authors}>{book.authors.join(', ')}</span>
          )}
        </div>
        {isExpanded && (
          <div id={detailId} className={styles.detail}>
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
        구매하기<span className="srOnly">, {book.title}</span>
      </ExternalLinkButton>
      <Button
        variant="gray"
        aria-expanded={isExpanded}
        aria-controls={isExpanded ? detailId : undefined}
        className={styles.toggle}
        onClick={toggle}
      >
        상세보기<span className="srOnly">, {book.title}</span>
        <ChevronIcon className={styles.chevron} />
      </Button>
    </li>
  );
});

/** Safari는 여는 괄호 뒤에서도 줄을 바꿔 「(」만 줄 끝에 남는다. 괄호와 다음 글자를 묶어 함께 내린다. */
function Title({ text }: { text: string }) {
  return text.split(/(\(.)/u).map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : (
      <Fragment key={index}>
        <wbr />
        <span className={styles.bracket}>{part}</span>
      </Fragment>
    ),
  );
}

type CoverProps = { ref: RefObject<HTMLDivElement | null>; book: Book; isLarge: boolean };

function Cover({ ref, book, isLarge }: CoverProps) {
  return (
    <div ref={ref} className={styles.cover}>
      {/* 원본 표지를 받는 동안 이미 받은 썸네일이 뒤에 보인다. */}
      <div
        className={styles.picture}
        style={
          isLarge && book.thumbnail ? { backgroundImage: `url("${book.thumbnail}")` } : undefined
        }
      >
        <CoverImage thumbnail={book.thumbnail} isLarge={isLarge} />
      </div>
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
