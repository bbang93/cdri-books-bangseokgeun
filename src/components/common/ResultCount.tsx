import styles from './ResultCount.module.css';

type ResultCountProps = {
  label: string;
  /** 아직 모르면 비워 둔다 */
  count?: number;
};

export function ResultCount({ label, count }: ResultCountProps) {
  return (
    <p role="status" className={styles.root}>
      <span>{label}</span>
      {count !== undefined && (
        <span>
          총 <span className={styles.count}>{count.toLocaleString('ko-KR')}</span>건
        </span>
      )}
    </p>
  );
}
