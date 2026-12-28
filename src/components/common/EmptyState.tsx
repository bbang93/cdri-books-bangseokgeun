import type { ReactNode } from 'react';
import { BookIcon } from './icons';
import styles from './EmptyState.module.css';

type EmptyStateProps = {
  message: string;
  /** 오류를 알릴 때 alert을 주면 화면 읽기 프로그램이 바로 읽는다 */
  role?: 'alert';
  action?: ReactNode;
};

export function EmptyState({ message, role, action }: EmptyStateProps) {
  return (
    <div className={styles.root}>
      <BookIcon />
      <p role={role}>{message}</p>
      {action}
    </div>
  );
}
