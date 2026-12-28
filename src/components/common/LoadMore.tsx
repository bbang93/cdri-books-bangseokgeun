import { useEffect, useEffectEvent, useRef } from 'react';
import { Button } from './Button';
import styles from './LoadMore.module.css';

export type LoadMoreProps = {
  onLoadMore: () => void;
  isLoading?: boolean;
  isError?: boolean;
};

/**
 * 화면에 가까워지면 다음 목록을 부른다.
 * 실패하면 자동으로 다시 부르지 않고 버튼을 눌러 이어 가게 한다.
 */
export function LoadMore({ onLoadMore, isLoading = false, isError = false }: LoadMoreProps) {
  const ref = useRef<HTMLDivElement>(null);
  const loadMore = useEffectEvent(onLoadMore);

  useEffect(() => {
    if (!ref.current || isLoading || isError) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadMore();
      },
      { rootMargin: '300px' },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [isLoading, isError]);

  return (
    <div ref={ref} className={styles.root}>
      {isError && !isLoading && <p role="alert">다음 목록을 불러오지 못했습니다.</p>}
      {/* disabled를 쓰면 누른 버튼이 포커스를 잃어 aria-disabled로 알린다. */}
      <Button
        variant="gray"
        aria-disabled={isLoading}
        onClick={() => {
          if (!isLoading) onLoadMore();
        }}
      >
        {isLoading ? '불러오는 중…' : isError ? '다시 시도' : '더 보기'}
      </Button>
    </div>
  );
}
