import type { ReactNode } from 'react';
import { BookIcon } from './icons';
import styles from './EmptyState.module.css';

type EmptyStateProps = { message: string; action?: ReactNode };

export function EmptyState({ message, action }: EmptyStateProps) {
  return (
    <div className={styles.root}>
      <BookIcon />
      <p>{message}</p>
      {action}
    </div>
  );
}
