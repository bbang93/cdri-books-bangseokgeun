import { type FormEvent, useRef, useState } from 'react';
import type { BookQuery, SearchTarget } from '../../api/searchBooks';
import { useDismiss } from '../../hooks/useDismiss';
import { Button } from '../common/Button';
import { CloseIcon } from '../common/icons';
import { Select } from '../common/Select';
import styles from './DetailSearch.module.css';

const TARGET_OPTIONS = [
  { value: 'title', label: '제목' },
  { value: 'person', label: '저자명' },
  { value: 'publisher', label: '출판사' },
] as const;

type DetailQuery = Required<BookQuery>;

type DetailSearchProps = {
  /** 지금 상세 검색 중이면 그 조건. 팝업을 다시 열 때 채워 둔다. */
  initialQuery?: DetailQuery;
  onSearch: (query: DetailQuery) => void;
};

export function DetailSearch({ initialQuery, onSearch }: DetailSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    setIsOpen(false);
    // 스크롤한 뒤 바깥을 눌러 닫을 때 화면이 버튼 위치로 튀지 않게 한다.
    triggerRef.current?.focus({ preventScroll: true });
  };
  useDismiss(rootRef, isOpen, close);

  return (
    <div
      ref={rootRef}
      className={styles.root}
      // Tab으로 팝업을 벗어나면 닫는다.
      onBlur={({ currentTarget, relatedTarget }) => {
        if (relatedTarget && !currentTarget.contains(relatedTarget)) setIsOpen(false);
      }}
    >
      <Button
        ref={triggerRef}
        variant="outline"
        size="small"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={styles.trigger}
        onClick={() => setIsOpen(!isOpen)}
      >
        상세검색
      </Button>
      {isOpen && (
        <DetailSearchPopup initialQuery={initialQuery} onSearch={onSearch} onClose={close} />
      )}
    </div>
  );
}

function DetailSearchPopup({
  initialQuery,
  onSearch,
  onClose,
}: DetailSearchProps & { onClose: () => void }) {
  const [target, setTarget] = useState<SearchTarget>(initialQuery?.target ?? 'title');
  const [keyword, setKeyword] = useState(initialQuery?.keyword ?? '');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = keyword.trim();
    if (!trimmed) return;
    onClose();
    onSearch({ target, keyword: trimmed });
  };

  return (
    <form role="dialog" aria-label="상세 검색" className={styles.popup} onSubmit={handleSubmit}>
      <button type="button" aria-label="닫기" className={styles.close} onClick={onClose}>
        <CloseIcon width={20} height={20} />
      </button>
      <div className={styles.fields}>
        <Select label="검색 조건" value={target} options={TARGET_OPTIONS} onChange={setTarget} />
        <input
          autoFocus
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="검색어 입력"
          aria-label="상세 검색어"
          enterKeyHint="search"
          autoComplete="off"
          className={styles.input}
        />
      </div>
      <Button type="submit" size="small">
        검색하기
      </Button>
    </form>
  );
}
