import type { ComponentProps } from 'react';
import styles from './Button.module.css';

type ButtonStyle = {
  variant?: 'primary' | 'gray' | 'outline';
  size?: 'medium' | 'small';
};

const classNames = ({ variant = 'primary', size = 'medium' }: ButtonStyle, className = '') =>
  `${styles.button} ${styles[variant]} ${styles[size]} ${className}`;

export function Button({
  variant,
  size,
  className,
  ...props
}: ButtonStyle & ComponentProps<'button'>) {
  return <button type="button" className={classNames({ variant, size }, className)} {...props} />;
}

/** 버튼 모양의 링크. 새 탭으로 연다. */
export function ExternalLinkButton({
  variant,
  size,
  className,
  children,
  ...props
}: ButtonStyle & ComponentProps<'a'>) {
  return (
    <a
      target="_blank"
      rel="noreferrer"
      className={classNames({ variant, size }, className)}
      {...props}
    >
      {children}
      <span className="srOnly"> (새 탭)</span>
    </a>
  );
}
