import { PAGE_SIZE } from '../../api/searchBooks';
import styles from './BookListSkeleton.module.css';

export function BookListSkeleton() {
  return (
    <div role="status" className={styles.root}>
      <span className="srOnly">책을 찾고 있습니다.</span>
      {Array.from({ length: PAGE_SIZE }, (_, index) => (
        <div key={index} className={styles.row}>
          <div className={styles.cover} />
          <div className={styles.title} />
          <div className={styles.buttons} />
        </div>
      ))}
    </div>
  );
}
