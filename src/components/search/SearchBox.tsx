import { type FormEvent, useRef, useState } from 'react';
import { MAX_KEYWORD_LENGTH } from '../../api/searchBooks';
import {
  addSearchHistory,
  removeSearchHistory,
  useSearchHistory,
} from '../../stores/searchHistory';
import { CloseIcon, SearchIcon } from '../common/icons';
import styles from './SearchBox.module.css';

type SearchBoxProps = {
  initialKeyword: string;
  onSearch: (keyword: string) => void;
};

export function SearchBox({ initialKeyword, onSearch }: SearchBoxProps) {
  const [keyword, setKeyword] = useState(initialKeyword);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const history = useSearchHistory();

  const search = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    addSearchHistory(trimmed);
    onSearch(trimmed);
  };

  // 폼 submit을 쓰면 한글 조합 중에 누른 Enter로 검색이 두 번 나가지 않는다.
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    search(keyword);
  };

  const handleRemove = (item: string) => {
    removeSearchHistory(item);
    // 누른 버튼이 사라지므로 포커스를 입력창으로 돌려 목록을 열어 둔다.
    inputRef.current?.focus();
  };

  return (
    <form
      role="search"
      className={styles.root}
      onSubmit={handleSubmit}
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) setIsHistoryOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !isHistoryOpen) return;
        // 기록 항목에서 닫으면 그 항목이 사라지므로 포커스를 입력창으로 돌린다.
        inputRef.current?.focus();
        setIsHistoryOpen(false);
      }}
    >
      <div className={styles.panel}>
        <div className={styles.field}>
          <button type="submit" aria-label="검색" className={`touchArea ${styles.submit}`}>
            <SearchIcon />
          </button>
          <input
            ref={inputRef}
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value);
              setIsHistoryOpen(true);
            }}
            onFocus={() => setIsHistoryOpen(true)}
            onClick={() => setIsHistoryOpen(true)}
            maxLength={MAX_KEYWORD_LENGTH}
            placeholder="검색어를 입력하세요"
            aria-label="검색어"
            enterKeyHint="search"
            autoComplete="off"
            className={styles.input}
          />
        </div>
        {isHistoryOpen && history.length > 0 && (
          // 항목을 눌러도 입력창이 포커스를 잃지 않아야 목록이 먼저 닫히지 않는다.
          <ul
            aria-label="검색 기록"
            className={styles.history}
            onMouseDown={(event) => event.preventDefault()}
          >
            {history.map((item) => (
              <li key={item} className={styles.historyItem}>
                <button
                  type="button"
                  className={styles.historyKeyword}
                  onClick={() => search(item)}
                >
                  {item}
                </button>
                <button
                  type="button"
                  aria-label={`${item} 검색 기록 삭제`}
                  className="touchArea"
                  onClick={() => handleRemove(item)}
                >
                  <CloseIcon />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </form>
  );
}
